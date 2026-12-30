package com.comicpanels

import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min

/**
 * Compares the pictures of two pages pixel by pixel, before "Update this page" removes the old one. A pixel is inked when
 * it is not (nearly) white on paper, so light grey ink counts. It does not use InkCells, whose rule is for walls.
 *
 * A picture is one byte per pixel: 0 without ink, else its shade from 1 (black, also shade 0) to 234, on the scale where
 * white is 255.
 */
object PageCompare {
  /** 299r + 587g + 114b, on white, below this is ink. Light grey ink (201) weighs 201000. */
  private const val INK_BELOW = 235_000

  /** A shade this pale is paler than every pen: black, dark grey 157, light grey 201. */
  private const val PALE_FROM = 215

  /**
   * The shades of the pens as `inkRows` writes them: black, dark grey, light grey. An equal shade in the old page and in
   * its template shows nothing about these: a pen's line lying on template ink of its own colour reads the same.
   */
  private val PEN_SHADES = byteArrayOf(1, 157.toByte(), 201.toByte())

  /** How far outside a white line's edge the soft edge of an old border may be gone, and how far inside, in px. */
  private const val EDGE_OUT_PX = 2.0
  private const val EDGE_IN_PX = 1.5

  /** The side of the squares the differences are counted in, to name the worst place. */
  private const val TILE = 64

  data class Result(
    val missing: Int,
    val extra: Int,
    val count: Int,
    val left: Int,
    val top: Int,
    val right: Int,
    val bottom: Int,
    val oldInk: Int = 0,
    val newInk: Int = 0,
    val allowedMissing: Int = 0,
    val allowedExtra: Int = 0,
  )

  /** The inked pixels of a picture, and for each segment [x1, y1, x2, y2] the share of it with ink at most 2 px away. */
  data class Along(val ink: Int, val shares: List<Double>)

  /** 299r + 587g + 114b of the pixel as it shows on white. */
  private fun lightness(argb: Int): Int {
    val a = argb ushr 24
    val grey = 299 * ((argb shr 16) and 255) + 587 * ((argb shr 8) and 255) + 114 * (argb and 255)
    return (grey * a + 255_000 * (255 - a)) / 255
  }

  fun isInk(argb: Int): Boolean = lightness(argb) < INK_BELOW

  /** Writes into `out`, for each pixel of the rows [y0, y0 + n) of a picture `width` wide, its shade, or 0 without ink. */
  fun inkRows(pixels: IntArray, width: Int, y0: Int, n: Int, out: ByteArray) {
    for (i in 0 until width * n) {
      val light = lightness(pixels[i])
      out[y0 * width + i] = if (light >= INK_BELOW) 0 else max(1, light / 1000).toByte()
    }
  }

  /** True when the picture has ink at (x, y) or next to it. */
  private fun near(ink: ByteArray, width: Int, height: Int, x: Int, y: Int): Boolean {
    for (j in max(0, y - 1)..min(height - 1, y + 1)) {
      for (i in max(0, x - 1)..min(width - 1, x + 1)) {
        if (ink[j * width + i].toInt() != 0) return true
      }
    }
    return false
  }

  /** True when a pixel next to (x, y), of its 8 neighbours, has ink darker than its own: what makes it a soft edge. */
  private fun besideDarker(ink: ByteArray, width: Int, height: Int, x: Int, y: Int): Boolean {
    val own = ink[y * width + x].toInt() and 255
    for (j in max(0, y - 1)..min(height - 1, y + 1)) {
      for (i in max(0, x - 1)..min(width - 1, x + 1)) {
        val other = ink[j * width + i].toInt() and 255
        if (other != 0 && other < own) return true
      }
    }
    return false
  }

  /** True when (x, y) lies at the edge of the line [x1, y1, x2, y2, half]: not deep inside it and not far from it. */
  private fun atEdge(line: DoubleArray, x: Int, y: Int): Boolean {
    val half = line[4]
    val wide = doubleArrayOf(line[0], line[1], line[2], line[3], half + EDGE_OUT_PX)
    val deep = doubleArrayOf(line[0], line[1], line[2], line[3], max(0.0, half - EDGE_IN_PX))
    return within(wide, 0, x, y) && !within(deep, 0, x, y)
  }

  private fun within(a: DoubleArray, at: Int, x: Int, y: Int): Boolean {
    val dx = a[at + 2] - a[at]
    val dy = a[at + 3] - a[at + 1]
    val length = dx * dx + dy * dy
    val t = if (length == 0.0) 0.0 else (((x - a[at]) * dx + (y - a[at + 1]) * dy) / length).coerceIn(0.0, 1.0)
    val ex = x - a[at] - t * dx
    val ey = y - a[at + 1] - t * dy
    return ex * ex + ey * ey <= a[at + 4] * a[at + 4]
  }

  fun inkAlong(ink: ByteArray, width: Int, height: Int, segments: List<DoubleArray>): Along {
    val shares = segments.map { (x1, y1, x2, y2) ->
      val steps = max(1, (max(kotlin.math.abs(x2 - x1), kotlin.math.abs(y2 - y1)) / 4).toInt())
      var seen = 0
      var inked = 0
      for (i in 0..steps) {
        val x = (x1 + (x2 - x1) * i / steps).toInt()
        val y = (y1 + (y2 - y1) * i / steps).toInt()
        if (x < 0 || y < 0 || x >= width || y >= height) continue
        seen++
        if ((-2..2).any { j -> (-2..2).any { k -> x + k in 0 until width && y + j in 0 until height && ink[(y + j) * width + x + k].toInt() != 0 } }) inked++
      }
      if (seen == 0) 1.0 else inked.toDouble() / seen
    }
    return Along(ink.count { it.toInt() != 0 }, shares)
  }

  /** The ink of the template picture, or null with the reason it is not used. */
  data class Template(val ink: ByteArray?, val unused: String)

  /**
   * The ink of the template picture `read` gives (width, height, ink), when it is as large as the page pictures. One that
   * is not, or that cannot be read, is as good as none: the pages are compared and no edge is allowed. The page pictures
   * have no such way out.
   */
  fun templateInk(width: Int, height: Int, read: () -> Triple<Int, Int, ByteArray>): Template =
    try {
      val (across, down, ink) = read()
      if (across == width && down == height) Template(ink, "") else Template(null, "it is $across x $down and the page picture $width x $height")
    } catch (t: Throwable) {
      Template(null, t.message ?: t.toString())
    }

  /** The pixels within `half` of each segment [x1, y1, x2, y2, half]. */
  private fun paint(areas: List<DoubleArray>, width: Int, height: Int): ByteArray {
    val out = ByteArray(width * height)
    for ((x1, y1, x2, y2, half) in areas.map { Segment(it[0], it[1], it[2], it[3], it[4]) }) {
      val dx = x2 - x1
      val dy = y2 - y1
      val length = dx * dx + dy * dy
      for (y in max(0, floor(min(y1, y2) - half).toInt())..min(height - 1, ceil(max(y1, y2) + half).toInt())) {
        for (x in max(0, floor(min(x1, x2) - half).toInt())..min(width - 1, ceil(max(x1, x2) + half).toInt())) {
          val t = if (length == 0.0) 0.0 else (((x - x1) * dx + (y - y1) * dy) / length).coerceIn(0.0, 1.0)
          val ex = x - x1 - t * dx
          val ey = y - y1 - t * dy
          if (ex * ex + ey * ey <= half * half) out[y * width + x] = 1
        }
      }
    }
    return out
  }

  private data class Segment(val x1: Double, val y1: Double, val x2: Double, val y2: Double, val half: Double)

  /**
   * `missing`: inked pixels of the old picture with no ink of the new one within 1 px, and not inked in `leftOut`.
   * `extra`: the other way round, outside the `exempt` segments and `leftOut`. `count` and the box are those of the square
   * with the most of them. `hidden` are pairs of segments [x1, y1, x2, y2, half, x1, y1, x2, y2, half]: a pixel of the old
   * picture that lies in both of a pair may be missing too.
   *
   * `template` is the picture of the old page's template, and `whites` are this plugin's white lines [x1, y1, x2, y2, half].
   * At the edge of one of them, where the round end or side of a white line covers 1 px more or less, a pixel of the old
   * picture may be missing where the template has ink, when it is pale (PALE_FROM, TASK-0152) or when its shade is the
   * template's, no pen's (PEN_SHADES) and a soft edge there, with darker template ink at one of its 8 neighbours
   * (TASK-0159). A mark of that very shade lying on such a soft edge is not told apart from it.
   */
  fun compare(
    old: ByteArray,
    new: ByteArray,
    width: Int,
    height: Int,
    exempt: List<DoubleArray>,
    leftOut: ByteArray? = null,
    hidden: List<DoubleArray> = emptyList(),
    template: ByteArray? = null,
    whites: List<DoubleArray> = emptyList(),
  ): Result {
    require(old.size == width * height && new.size == width * height && (leftOut == null || leftOut.size == width * height) && (template == null || template.size == width * height)) { "the pictures differ in size" }
    val free = paint(exempt, width, height)
    val across = (width + TILE - 1) / TILE
    val tiles = across * ((height + TILE - 1) / TILE)
    val counts = IntArray(tiles)
    val boxes = Array(tiles) { intArrayOf(width, height, -1, -1) }
    var missing = 0
    var extra = 0
    var oldInk = 0
    var newInk = 0
    var allowedMissing = 0
    var allowedExtra = 0
    for (y in 0 until height) {
      for (x in 0 until width) {
        val at = y * width + x
        val gone = leftOut != null && leftOut[at].toInt() != 0
        if (old[at].toInt() != 0) oldInk++
        if (new[at].toInt() != 0) newInk++
        var lost = old[at].toInt() != 0 && !near(new, width, height, x, y)
        var added = new[at].toInt() != 0 && !near(old, width, height, x, y)
        val softEdge = lost && template != null && template[at].toInt() != 0 &&
          ((old[at].toInt() and 255) >= PALE_FROM || (template[at] == old[at] && old[at] !in PEN_SHADES && besideDarker(template, width, height, x, y))) && whites.any { atEdge(it, x, y) }
        if (lost && (gone || softEdge || hidden.any { within(it, 0, x, y) && within(it, 5, x, y) })) {
          lost = false
          allowedMissing++
        }
        if (added && (gone || free[at].toInt() != 0)) {
          added = false
          allowedExtra++
        }
        if (!lost && !added) continue
        if (lost) missing++ else extra++
        val tile = (y / TILE) * across + x / TILE
        counts[tile]++
        val box = boxes[tile]
        box[0] = min(box[0], x)
        box[1] = min(box[1], y)
        box[2] = max(box[2], x)
        box[3] = max(box[3], y)
      }
    }
    var worst = 0
    for (i in 1 until tiles) if (counts[i] > counts[worst]) worst = i
    if (counts[worst] == 0) return Result(0, 0, 0, 0, 0, 0, 0, oldInk, newInk, allowedMissing, allowedExtra)
    val box = boxes[worst]
    return Result(missing, extra, counts[worst], box[0], box[1], box[2], box[3], oldInk, newInk, allowedMissing, allowedExtra)
  }
}
