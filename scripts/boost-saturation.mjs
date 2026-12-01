/**
 * 给 glb 文件中所有 baseColorTexture 增加饱和度（默认 +20%）
 *
 * 用法：node scripts/boost-saturation.mjs <输入.glb> [饱和度倍率]
 * 示例：node scripts/boost-saturation.mjs public/models/ryan.glb 1.2
 */

import { NodeIO } from '@gltf-transform/core'
import sharp from 'sharp'
import path from 'path'
import fs from 'fs'

const inputPath = process.argv[2]
const satMultiplier = parseFloat(process.argv[3] || '1.2')

if (!inputPath) {
  console.error('用法: node scripts/boost-saturation.mjs <glb路径> [饱和度倍率(默认1.2)]')
  process.exit(1)
}

const resolvedPath = path.resolve(inputPath)
if (!fs.existsSync(resolvedPath)) {
  console.error(`文件不存在: ${resolvedPath}`)
  process.exit(1)
}

console.log(`📂 读取: ${resolvedPath}`)
console.log(`🎨 饱和度倍率: ${satMultiplier} (+${Math.round((satMultiplier - 1) * 100)}%)`)

const io = new NodeIO()
const doc = await io.read(resolvedPath)
const root = doc.getRoot()

// 收集所有 baseColor Texture（去重，多材质共用同一张贴图的情况）
const textures = new Map() // Texture → 来源描述
for (const mat of root.listMaterials()) {
  const tex = mat.getBaseColorTexture()
  if (tex && !textures.has(tex)) {
    textures.set(tex, `${mat.getName() || '(unnamed)'}·baseColor`)
  }
}

if (textures.size === 0) {
  console.log('⚠️  没有找到 baseColorTexture，跳过。')
  process.exit(0)
}

console.log(`🔍 发现 ${textures.size} 张 baseColor 纹理，开始处理...`)

let ok = 0, skip = 0

for (const [tex, owner] of textures) {
  const mimeType = tex.getMimeType()
  const size = tex.getSize()
  const inBuffer = tex.getImage()
  const inKB = (inBuffer.length / 1024).toFixed(1)

  process.stdout.write(`  • [${owner}] ${size.width}×${size.height} ${mimeType} (${inKB}KB) → `)

  // sharp 处理饱和度
  try {
    const outBuffer = await sharp(inBuffer)
      .modulate({ saturation: satMultiplier })
      .toBuffer()

    tex.setImage(outBuffer)
    const outKB = (outBuffer.length / 1024).toFixed(1)
    console.log(`✅ 完成 (${outKB}KB)`)
    ok++
  } catch (err) {
    console.log(`❌ 失败: ${err.message}`)
    skip++
  }
}

console.log(`\n📊 成功 ${ok}, 跳过 ${skip}`)
console.log(`💾 写回: ${resolvedPath}`)

await io.write(resolvedPath, doc)
console.log('🎉 完成！Ctrl+F5 刷新浏览器查看效果。')
