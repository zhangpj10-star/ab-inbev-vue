/**
 * API 报文加密与 `/e/` 加密推广链接共用的 16 字节 AES key。
 *
 * 单独放一个无 import 的模块：netaes.js（API 报文）和 entryCipher.js（推广链接）
 * 共用同一份 key，不复制常量；测试只 import entryCipher，不会碰到 Md5.ts，
 * Node 20 也能跑。
 */

/** 16 字节 key 的字节值（原 CRYPTOJSKEY，保持顺序不变）。 */
const KEY_BYTES = [
  0x3a, 0x6c, 0x25, 0x26, 0x2f, 0x1f, 0x30, 0x34, 0x19, 0x1b, 0x1d, 0x3d, 0x05, 0x4d, 0x2c, 0x2c,
]

/**
 * @returns {string} 16 字符的 key 字符串
 */
export function getCryptoKeyString() {
  return KEY_BYTES.map((byte) => String.fromCharCode(byte)).join('')
}
