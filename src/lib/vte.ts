// 精简版终端缓冲：近似实现原 GUI 的 VTE 解析（CR/LF/BS/TAB、SGR 16 色、EL/ED、CUP）
export interface TermSegment {
  text: string;
  color: string | null;
}

interface Cell {
  ch: string;
  color: string | null;
}

type EscState = "text" | "esc" | "csi" | "osc" | "oscEsc";

const MAX_ROWS = 5000;
const TAB_WIDTH = 8;

// 标准 16 色终端调色板（深色背景）
const PALETTE: readonly string[] = [
  "#3B4048",
  "#E06C75",
  "#98C379",
  "#E5C07B",
  "#61AFEF",
  "#C678DD",
  "#56B6C2",
  "#D8DEE9",
  "#5C6370",
  "#EF8B93",
  "#B5E08C",
  "#F0D19A",
  "#7CC0FF",
  "#D79BEA",
  "#7FD4DD",
  "#FFFFFF",
];

export const TERM_DEFAULT_COLOR = "#E6EAF2";
export const TERM_LOCAL_COLOR = "#9FB8DB";
export const TERM_INPUT_COLOR = "#9FE0DB";

export class TerminalBuffer {
  private rows: Cell[][] = [[]];
  private row = 0;
  private col = 0;
  private color: string | null = null;
  private state: EscState = "text";
  private params = "";

  feed(chunk: string): void {
    for (const ch of chunk) this.step(ch);
    this.trim();
  }

  // 本地提示（打开/关闭/发送回显），不经过转义解析
  writeText(text: string, color: string): void {
    for (const ch of text) {
      if (ch === "\n") {
        this.newline();
      } else if (ch === "\r") {
        this.col = 0;
      } else {
        this.color = color;
        this.put(ch);
      }
    }
    this.color = null;
    this.trim();
  }

  clear(): void {
    this.rows = [[]];
    this.row = 0;
    this.col = 0;
    this.color = null;
    this.state = "text";
    this.params = "";
  }

  getRows(): TermSegment[][] {
    return this.rows.map((line) => {
      const segments: TermSegment[] = [];
      for (const cell of line) {
        const last = segments[segments.length - 1];
        if (last && last.color === cell.color) last.text += cell.ch;
        else segments.push({ text: cell.ch, color: cell.color });
      }
      return segments;
    });
  }

  getText(): string {
    return this.rows
      .map((line) =>
        line
          .map((cell) => cell.ch)
          .join("")
          .replace(/\s+$/, ""),
      )
      .join("\n")
      .replace(/\n+$/, "");
  }

  private step(ch: string): void {
    if (this.state === "osc") {
      if (ch === "\u0007") this.state = "text";
      else if (ch === "\u001b") this.state = "oscEsc";
      return;
    }
    if (this.state === "oscEsc") {
      this.state = ch === "\\" ? "text" : "osc";
      return;
    }
    if (this.state === "esc") {
      if (ch === "[") {
        this.params = "";
        this.state = "csi";
      } else if (ch === "]") {
        this.state = "osc";
      } else {
        this.state = "text";
      }
      return;
    }
    if (this.state === "csi") {
      const code = ch.charCodeAt(0);
      if (code >= 0x40 && code <= 0x7e) {
        this.applyCsi(ch, this.params);
        this.state = "text";
      } else if (this.params.length < 32) {
        this.params += ch;
      }
      return;
    }

    switch (ch) {
      case "\u001b":
        this.state = "esc";
        break;
      case "\r":
        this.col = 0;
        break;
      case "\n":
      case "\u000b":
      case "\f":
        this.newline();
        break;
      case "\b":
        if (this.col > 0) this.col -= 1;
        break;
      case "\t": {
        const target = (Math.floor(this.col / TAB_WIDTH) + 1) * TAB_WIDTH;
        while (this.col < target) this.put(" ");
        break;
      }
      default: {
        const code = ch.codePointAt(0) ?? 0;
        if (code >= 0x20 && code !== 0x7f) this.put(ch);
      }
    }
  }

  private applyCsi(final: string, rawParams: string): void {
    const params = rawParams
      .split(";")
      .map((part) => (part === "" ? Number.NaN : Number.parseInt(part, 10)));

    if (final === "m") {
      this.applySgr(params);
      return;
    }
    if (final === "K") {
      const line = this.rows[this.row];
      if (this.col < line.length) line.splice(this.col);
      return;
    }
    if (final === "J") {
      const line = this.rows[this.row];
      if (this.col < line.length) line.splice(this.col);
      this.rows = this.rows.slice(0, this.row + 1);
      return;
    }
    if (final === "C") {
      const n = Number.isNaN(params[0]) ? 1 : Math.max(1, params[0]);
      for (let i = 0; i < n; i += 1) this.put(" ");
      return;
    }
    if (final === "D") {
      const n = Number.isNaN(params[0]) ? 1 : Math.max(1, params[0]);
      this.col = Math.max(0, this.col - n);
      return;
    }
    if (final === "G") {
      const n = Number.isNaN(params[0]) ? 1 : Math.max(1, params[0]);
      this.col = n - 1;
      return;
    }
    // H / f 等光标定位对行缓冲没有意义，忽略
  }

  private applySgr(params: number[]): void {
    if (params.length === 0) {
      this.color = null;
      return;
    }
    let index = 0;
    while (index < params.length) {
      const value = params[index];
      if (Number.isNaN(value) || value === 0) {
        this.color = null;
        index += 1;
      } else if (value === 1) {
        index += 1;
      } else if (value >= 30 && value <= 37) {
        this.color = PALETTE[value - 30];
        index += 1;
      } else if (value === 39) {
        this.color = null;
        index += 1;
      } else if (value >= 90 && value <= 97) {
        this.color = PALETTE[value - 90 + 8];
        index += 1;
      } else if (value === 38 || value === 48) {
        // 256 色扩展：38;5;n / 48;5;n，跳过参数
        index += params[index + 1] === 5 ? 3 : 2;
      } else {
        index += 1;
      }
    }
  }

  private put(ch: string): void {
    const line = this.rows[this.row];
    while (line.length < this.col) line.push({ ch: " ", color: null });
    const cell: Cell = { ch, color: this.color };
    if (this.col < line.length) line[this.col] = cell;
    else line.push(cell);
    this.col += 1;
  }

  private newline(): void {
    this.row += 1;
    if (!this.rows[this.row]) this.rows[this.row] = [];
    this.col = 0;
  }

  private trim(): void {
    if (this.rows.length > MAX_ROWS) {
      this.rows = this.rows.slice(this.rows.length - MAX_ROWS);
      this.row = this.rows.length - 1;
    }
    if (this.row >= this.rows.length) {
      this.rows.push([]);
      this.row = this.rows.length - 1;
    }
  }
}
