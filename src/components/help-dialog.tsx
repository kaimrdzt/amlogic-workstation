import { CircleHelp, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface HelpDialogProps {
  open: boolean;
  onClose: () => void;
}

interface Section {
  title: string;
  items: string[];
}

// 功能说明：写清每个按钮背后执行的命令与前置条件
const SECTIONS: Section[] = [
  {
    title: "1 · 设备",
    items: [
      "刷新状态：先执行 identify（探测 USB 设备，默认等 10 秒），再执行 list（枚举串口通道），结果回填顶部“设备”徽章；未接设备显示“未接入 (1b8e:c003)”。",
      "读 ChipID：执行 chipid，输出进日志区。",
      "预检：执行 preflight --json，检查注入所需文件是否齐全（exit=0 ✓ 表示通过）。",
      "审计计划：执行 audit-plan --commands cmdlists/highan_probe.txt --profile read --channel serial --term cr --json，生成只读命令审计计划；串口打开时禁用。",
    ],
  },
  {
    title: "2 · 注入烧录代理（只写 RAM，不动 flash）",
    items: [
      "选择 DDR.USB 与 UBOOT.USB 两个文件后点“注入并探活”：执行 inject --ddr \"…\" --uboot \"…\" --run-offset 0 --block 0x1000，把引导代理注入内存并探测设备。",
      "此步骤不修改 flash，可反复执行。",
    ],
  },
  {
    title: "3 · 任意 U-Boot / chainload（USB 可能失联，看串口）",
    items: [
      "注入任意 U-Boot：执行 inject-any \"payload\" 0x01000000（勾选 raw 时追加 --raw）。",
      "chainload 跳板：执行 chainload \"payload\" 0x01000000，跳转到指定 U-Boot。",
      "dump 原厂U-Boot：弹出保存对话框后执行 dump-mem 0x01000000 0x80000 文件 --chunk 0x10000，把内存读出成文件。",
      "命令审计(只读)：执行 audit --commands cmdlists/read.txt --profile read …，只发只读命令；串口打开时禁用。",
    ],
  },
  {
    title: "4 · 刷写（需代理运行）",
    items: [
      "刷写：执行 flash 分区 \"镜像\"；分区选 bootloader 时必须先勾选“允许刷 bootloader”，命令追加 --type bootloader --force（回滚=再次短接进 ROM 注入代理）。",
      "刷 DTB：执行 dtb \"镜像\"。",
    ],
  },
  {
    title: "5 · U-Boot 命令透传",
    items: [
      "发送：执行 bulkcmd \"命令\"，输入框回车等效；burn_complete：执行 bulkcmd \"burn_complete 1\"。",
      "串口探测：执行 serialprobe \"命令\" --port COM14 --baud 115200（与本卡命令框共用输入）；串口打开时禁用。",
      "串口 CR / LF / CRLF：不经 CLI，直接向已打开的串口写“命令 + 对应换行”，用于手动试探串口。",
    ],
  },
  {
    title: "6 · 串口终端与日志",
    items: [
      "选择端口 / 波特率 / 编码后点“打开”（走 Web Serial：USB 转串口可用，主板板载 COM 口可能不支持）；输入行回车固定发送 \\r。",
      "终端头部：复制（优先复制选中文本）、全部复制、清除输出。",
      "日志按 [CLI] 命令行 / [UI] 界面动作 / [ERR] 错误 / [SYS] 系统 着色，上限 800 条、自动吸底；选中文字后右键可复制。",
      "exit=0 ✓ 表示该命令成功，exit=1 表示失败（原因看上方输出）。",
    ],
  },
  {
    title: "7 · 窗口与缩放",
    items: [
      "窗口固定为 1346×933，不可拉伸，布局保持稳定。",
      "缩放：Ctrl+滚轮 或 Ctrl+= / Ctrl+- / Ctrl+0，在 50 / 75 / 100 / 125 / 150% 五档间切换（整数档位渲染锐利），设置自动记住。",
      "前置条件：设备需短接进 ROM（VID 1b8e PID c003）；所有命令逐行显示在日志区。",
    ],
  },
];

export function HelpDialog({ open, onClose }: HelpDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-6"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="flex max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="功能说明"
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
            <CircleHelp className="h-5 w-5 text-primary" />
            功能说明（每个功能怎么做的）
          </h2>
          <Button variant="outline" size="sm" onClick={onClose} aria-label="关闭功能说明">
            <X className="h-4 w-4" />
            关闭
          </Button>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {SECTIONS.map((section) => (
            <section key={section.title}>
              <h3 className="mb-1.5 text-sm font-semibold text-primary">{section.title}</h3>
              <ul className="space-y-1.5">
                {section.items.map((item) => (
                  <li
                    key={item}
                    className="flex gap-2 text-sm leading-relaxed text-foreground/90"
                  >
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-border" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <p className="rounded-lg border border-border bg-muted/50 px-4 py-3 text-sm leading-relaxed text-foreground/90">
            快速上手：短接进 ROM（1b8e:c003）→ 刷新状态 → 选择 DDR.USB / UBOOT.USB
            点“注入并探活”→ 按需执行注入 / 刷写 / 命令透传，全程结果看日志区。
          </p>
        </div>
      </div>
    </div>
  );
}
