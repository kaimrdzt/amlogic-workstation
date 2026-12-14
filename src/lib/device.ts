// 设备在线判定：CLI `list` 输出形如 "1b8e:c003 不存在" / "1b8e:c003 在位"
export function judgeDevice(text: string, code: number): boolean {
  if (code !== 0) return false;
  if (/不存在|未发现|未接入|not\s+found|absent/i.test(text)) return false;
  return /1b8e|c003|在位|found/i.test(text);
}
