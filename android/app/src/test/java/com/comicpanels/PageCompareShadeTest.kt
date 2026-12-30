package com.comicpanels

import kotlin.math.max
import kotlin.math.min
import kotlin.math.sqrt
import kotlin.random.Random
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * The soft edge of an old template beside a white line: pale (TASK-0152) or the template's own shade (TASK-0159). All
 * coordinates are made up here.
 */
class PageCompareShadeTest {
  private val black = 1.toByte()
  private val darkGrey = 157.toByte()
  private val lightGrey = 201.toByte()
  private val grey = 191.toByte()

  private fun line(x1: Int, y1: Int, x2: Int, y2: Int, half: Int) =
    doubleArrayOf(x1.toDouble(), y1.toDouble(), x2.toDouble(), y2.toDouble(), half.toDouble())

  // White marks 13 px wide (7 to a side, rounded up) and caps 2 px wide, as in the five pixels of 2026-12-29.
  private val fiveWidth = 1100
  private val fiveHeight = 1300
  private val whites = listOf(
    line(938, 129, 938, 651, 7), line(934, 124, 943, 124, 1), line(980, 124, 989, 124, 1),
    line(980, 655, 989, 655, 1), line(980, 1246, 989, 1246, 1), line(675, 1261, 900, 1261, 7),
  )
  private val onlyOld = listOf(932 to 717, 668 to 1261)
  private val onlyNew = listOf(989 to 125, 989 to 654, 989 to 1247)

  // The mark of (932, 717) lies below the first one.
  private val lines = whites + listOf(line(938, 669, 938, 1240, 7))

  private fun picture(shade: Byte, places: List<Pair<Int, Int>>) =
    ByteArray(fiveWidth * fiveHeight).also { for ((x, y) in places) it[y * fiveWidth + x] = shade }

  /** The new ink the comparison is told to allow: up to 2 px from a white line, as `lookDiffers` gives it. */
  private fun exempt(around: List<DoubleArray>) = around.map { doubleArrayOf(it[0], it[1], it[2], it[3], it[4] + 2) }

  private fun five(old: ByteArray, new: ByteArray, template: ByteArray?, around: List<DoubleArray> = lines) =
    PageCompare.compare(old, new, fiveWidth, fiveHeight, exempt(lines), null, emptyList(), template, around)

  /** The template of the five pixels: each is the soft edge of a black border, which lies beside it. */
  private fun bordered() = picture(grey, onlyOld + onlyNew).also { for ((x, y) in onlyOld + onlyNew) it[y * fiveWidth + x + 1] = black }

  @Test
  fun aThinMarkWithNoDarkerInkBesideItIsNotASoftEdge() {
    // 201 x 4 px of one shade along the edge of a white line, in the old page and its template, gone from the new page.
    val white = listOf(line(20, 50, 220, 50, 5))
    for (shade in listOf(102, 158, 191, 202)) {
      val mark = picture(shade.toByte(), (20..220).flatMap { x -> (54..57).map { y -> x to y } })
      val result = five(mark, picture(shade.toByte(), emptyList()), mark, white)
      assertEquals("shade $shade", 201 * 4, result.missing)
    }
  }

  @Test
  fun darkerTemplateInkAtAnyOfTheEightNeighboursMakesASoftEdge() {
    val (x, y) = 932 to 717
    for (dy in -1..1) for (dx in -1..1) {
      if (dx == 0 && dy == 0) continue
      // 158 is darker than 191, and both are negative as signed bytes.
      for ((beside, missing) in listOf(1 to 0, 158 to 0, 191 to 1, 192 to 1)) {
        val template = picture(grey, listOf(x to y)).also { it[(y + dy) * fiveWidth + x + dx] = beside.toByte() }
        assertEquals("$beside at $dx,$dy", missing, five(picture(grey, listOf(x to y)), picture(grey, emptyList()), template).missing)
      }
    }
  }

  @Test
  fun theFivePixelsOfAKeptPagePass() {
    val result = five(picture(grey, onlyOld), picture(grey, onlyNew), bordered())
    assertEquals(0, result.missing)
    assertEquals(0, result.extra)
    assertEquals(2, result.allowedMissing)
    assertEquals(3, result.allowedExtra)
  }

  @Test
  fun aDarkerShadeThatIsNotTheTemplatesDoesNotPass() {
    val template = picture(grey, onlyOld + onlyNew)
    for (other in listOf(black, darkGrey, 190.toByte(), 192.toByte(), 214.toByte())) {
      assertEquals(2, five(picture(other, onlyOld), picture(other, onlyNew), template).missing)
    }
    // From 215 on the pixel is paler than every pen, and the template's ink there is enough (TASK-0152).
    assertEquals(0, five(picture(215.toByte(), onlyOld), picture(grey, onlyNew), template).missing)
    // The template's own shade, with the border beside it, does pass.
    assertEquals(0, five(picture(grey, onlyOld), picture(grey, onlyNew), bordered()).missing)
  }

  @Test
  fun aPensOwnShadeOnTheTemplateDoesNotExcuseALostPixel() {
    // A stroke of the drawing on template ink of its own colour reads the same as the template alone.
    for (pen in listOf(black, darkGrey, lightGrey)) {
      val template = picture(pen, onlyOld).also { for ((x, y) in onlyOld) if (pen != black) it[y * fiveWidth + x + 1] = black }
      val result = five(picture(pen, onlyOld), picture(pen, emptyList()), template)
      assertEquals(2, result.missing)
    }
  }

  @Test
  fun thePixelsThreePxFromTheWhiteDoNotPass() {
    // 3 px outside the edge of the white: 10 px from a mark of half 7.
    val old = listOf(928 to 717, 665 to 1261)
    val new = listOf(993 to 124, 989 to 659)
    val result = five(picture(grey, old), picture(grey, new), picture(grey, old + new))
    assertEquals(2, result.missing)
    assertEquals(2, result.extra)
  }

  @Test
  fun withoutTheTemplatePictureNothingExtraPasses() {
    for (result in listOf(five(picture(grey, onlyOld), picture(grey, onlyNew), null), five(picture(grey, onlyOld), picture(grey, onlyNew), picture(grey, onlyOld + onlyNew), emptyList()))) {
      assertEquals(2, result.missing)
      assertEquals(0, result.extra)
    }
  }

  /**
   * The soft fade of a level template border seen on 2026-12-29 (TASK-0172): 242 (no ink), 170, 53, 6, black, 29, 145,
   * 233, its dark ink on rows 100 to 107. A white mark 11 px wide lies over rows 99 to 109, so its edges are the whole soft
   * fade, and the check gets it as a segment of half 6.
   */
  private fun faded(): ByteArray {
    val out = ByteArray(width * height)
    val rows = mapOf(99 to 170, 100 to 53, 101 to 6, 102 to 1, 103 to 1, 104 to 1, 105 to 1, 106 to 1, 107 to 29, 108 to 145, 109 to 233)
    for ((y, shade) in rows) for (x in 20 until 220) out[y * width + x] = shade.toByte()
    return out
  }

  private fun whitened(rows: IntRange) = faded().also { for (y in rows) for (x in 20 until 220) it[y * width + x] = 0 }

  @Test
  fun aWideMarkOverASoftBorderPassesWhereTheTwoPicturesDifferAtItsEdge() {
    val mark = listOf(line(20, 104, 219, 104, 6))
    // One picture covers a row less or more than the other, on either side of the mark.
    for (other in listOf(99..109, 99..108, 100..109, 98..110, 100..108)) {
      for ((old, new) in listOf(99..109 to other, other to 99..109)) {
        val result = PageCompare.compare(whitened(old), whitened(new), width, height, exempt(mark), null, emptyList(), faded(), mark)
        assertEquals("$old $new", 0 to 0, result.missing to result.extra)
      }
    }
    // A black stroke of the drawing lost under no white line is still found.
    val drawn = whitened(99..109).also { for (x in 40 until 60) for (y in 140..143) it[y * width + x] = black }
    assertEquals(80, PageCompare.compare(drawn, whitened(99..109), width, height, exempt(mark), null, emptyList(), faded(), mark).missing)
  }

  @Test
  fun theLastSoftRowTheWiderMarkOfTheNewTemplateCoversPasses() {
    // TASK-0172: a border 8 px on rows 84 to 91 with a soft edge of 2 rows on each side, the far one of shade 214. The
    // page's 11 px mark should cover rows 83 to 93 and lies a pixel off, on 82 to 92 (or, mirrored, 83 to 93 of 82 to 92).
    // The mark in the new template is 1 px wider on each side. The check gets the page's mark as a segment of half 6.
    for ((far, mark) in listOf(93 to 87, 82 to 88)) {
      for (upright in listOf(false, true)) {
        fun rows(shades: (Int) -> Int) = ByteArray(width * height).also {
          for (across in 60 until 120) for (along in 20 until 160) {
            it[if (upright) along * width + across else across * width + along] = shades(across).toByte()
          }
        }
        val mirrored = far < mark
        val soft = { row: Int ->
          when (if (mirrored) 175 - row else row) {
            82 -> 214
            83 -> 100
            in 84..91 -> 1
            92 -> 100
            93 -> 214
            else -> 0
          }
        }
        val old = rows { if (it in mark - 5..mark + 5) 0 else soft(it) }
        val new = rows { if (it in mark - 6..mark + 6) 0 else soft(it) }
        val on = listOf(if (upright) line(mark, 20, mark, 159, 6) else line(20, mark, 159, mark, 6))
        val result = PageCompare.compare(old, new, width, height, exempt(on), null, emptyList(), rows(soft), on)
        assertEquals("far $far, upright $upright", 0 to 0, result.missing to result.extra)
        assertTrue(result.allowedMissing > 0)
        // Without the template picture the same pixels are missing.
        assertTrue(PageCompare.compare(old, new, width, height, exempt(on), null, emptyList(), null, on).missing > 0)
      }
    }
  }

  // Random pages. The template holds borders with soft edges. Draw lays white over some stretches and draws new black
  // borders. The old page and the new template cover the soft pixels at the edge of the white each in their own way.

  private val width = 240
  private val height = 180
  private val pens = listOf(black, darkGrey, lightGrey)

  private fun distance(l: DoubleArray, x: Int, y: Int): Double {
    val dx = l[2] - l[0]
    val dy = l[3] - l[1]
    val length = dx * dx + dy * dy
    val t = if (length == 0.0) 0.0 else (((x - l[0]) * dx + (y - l[1]) * dy) / length).coerceIn(0.0, 1.0)
    val ex = x - l[0] - t * dx
    val ey = y - l[1] - t * dy
    return sqrt(ex * ex + ey * ey)
  }

  private fun paint(out: ByteArray, l: DoubleArray, shade: (Int, Int) -> Byte?) {
    for (y in max(0, (min(l[1], l[3]) - l[4]).toInt() - 1)..min(height - 1, (max(l[1], l[3]) + l[4]).toInt() + 1)) {
      for (x in max(0, (min(l[0], l[2]) - l[4]).toInt() - 1)..min(width - 1, (max(l[0], l[2]) + l[4]).toInt() + 1)) {
        if (distance(l, x, y) <= l[4]) shade(x, y)?.let { out[y * width + x] = it }
      }
    }
  }

  private class Sheet(val template: ByteArray, val rim: BooleanArray, val whites: List<DoubleArray>, val old: ByteArray, val new: ByteArray)

  private fun randomLine(random: Random, half: Int): DoubleArray {
    val x = 20 + random.nextInt(width - 40)
    val y = 20 + random.nextInt(height - 40)
    return if (random.nextBoolean()) line(x, y, min(width - 10, x + 20 + random.nextInt(150)), y, half)
    else line(x, y, x, min(height - 10, y + 20 + random.nextInt(120)), half)
  }

  /** The shades of the soft rims and of the marks that are no pen's: 15 to 207 in steps of 16. */
  private val softShades = List(13) { (15 + 16 * it).toByte() }

  /** A rim shade: mostly one a mark can have too, sometimes a pale one (215 to 234). */
  private fun softShade(random: Random): Byte =
    if (random.nextInt(4) == 0) (215 + random.nextInt(20)).toByte() else softShades[random.nextInt(softShades.size)]

  private fun sheet(random: Random): Sheet {
    val template = ByteArray(width * height)
    val borders = List(5) { randomLine(random, 3 + random.nextInt(3)) }
    val soft = softShade(random)
    // The pixels of the 1 px soft rim of a border, as built here; a border's black body is not rim.
    val rim = BooleanArray(width * height)
    for (b in borders) {
      paint(template, doubleArrayOf(b[0], b[1], b[2], b[3], b[4] + 1)) { x, y -> if (distance(b, x, y) > b[4]) rim[y * width + x] = true; null }
      paint(template, doubleArrayOf(b[0], b[1], b[2], b[3], b[4] + 1)) { x, y -> if (template[y * width + x] == black) null else if (random.nextInt(4) == 0) softShade(random) else soft }
      paint(template, b) { _, _ -> black }
    }
    // A moved or merged border: white over a stretch of an old one, with a cap 2 px wide at some ends.
    val whites = mutableListOf<DoubleArray>()
    for (b in borders.take(1 + random.nextInt(4))) {
      val half = b[4].toInt() + 2
      val cut = random.nextInt(30)
      val level = b[1] == b[3]
      val white = if (level) doubleArrayOf(b[0] + cut, b[1], b[2], b[3], half.toDouble()) else doubleArrayOf(b[0], b[1] + cut, b[2], b[3], half.toDouble())
      whites.add(white)
      if (random.nextBoolean()) {
        val x = white[2].toInt()
        val y = white[3].toInt()
        whites.add(line(x - 9, min(height - 1, y + half + 3), x, min(height - 1, y + half + 3), 1))
      }
    }
    val added = List(1 + random.nextInt(3)) { randomLine(random, 5) }
    fun render(): ByteArray {
      val out = template.copyOf()
      for (w in whites) {
        paint(out, doubleArrayOf(w[0], w[1], w[2], w[3], w[4] + 2)) { x, y ->
          val at = y * width + x
          val d = distance(w, x, y)
          val atEdge = d > max(0.0, w[4] - 1.5)
          // A soft pixel at the edge is covered by one rendering and not by another; the rest is the same in both.
          val covered = if (atEdge && template[at] != black && template[at].toInt() != 0) random.nextBoolean() else d <= w[4]
          // A pale soft pixel need not read the same in the page picture as in the template picture.
          val pale = atEdge && (template[at].toInt() and 255) >= 215
          if (covered) 0 else if (pale) (215 + random.nextInt(20)).toByte() else null
        }
      }
      for (a in added) paint(out, a) { _, _ -> black }
      return out
    }
    for (i in rim.indices) if (template[i] == black) rim[i] = false
    return Sheet(template, rim, whites, render(), render())
  }

  private fun look(s: Sheet, old: ByteArray, new: ByteArray) =
    PageCompare.compare(old, new, width, height, exempt(s.whites), null, emptyList(), s.template, s.whites)

  @Test
  fun noRandomPageWithoutADrawingIsKept() {
    val random = Random(159)
    var allowedMissing = 0
    var allowedExtra = 0
    repeat(400) { n ->
      val s = sheet(random)
      val result = look(s, s.old, s.new)
      assertEquals("page $n", 0 to 0, result.missing to result.extra)
      allowedMissing += result.allowedMissing
      allowedExtra += result.allowedExtra
    }
    // The pages do differ, in both directions.
    assertTrue("$allowedMissing $allowedExtra", allowedMissing > 100 && allowedExtra > 100)
  }

  /**
   * What the check cannot see, said without its rules: a mark with exactly the shade of the old border's 1 px soft rim,
   * lying on that rim beside a white line.
   */
  private fun unseeable(s: Sheet, old: ByteArray, x: Int, y: Int): Boolean {
    val at = y * width + x
    return s.rim[at] && old[at] == s.template[at] && s.whites.any { distance(it, x, y) > it[4] - 1.5 && distance(it, x, y) <= it[4] + 2 }
  }

  @Test
  fun aRandomPageWithAHoleInAMarkIsKeptUnlessTheMarkIsOnTheSoftRimInItsShade() {
    // The hole is 3 x 3 px of the new page around a pixel of a mark, not that one pixel: less than 1 px off is allowed.
    val random = Random(160)
    var unseen = 0
    var penOnItsColour = 0
    var softOnOtherTemplateInk = 0
    repeat(4000) { n ->
      val s = sheet(random)
      val old = s.old.copyOf()
      val new = s.new.copyOf()
      // Marks 1 px wide in pen colours and soft shades, the same on both pages, half of them through the edge of a white line.
      val places = mutableListOf<Pair<Int, Int>>()
      repeat(4) { i ->
        val w = s.whites[random.nextInt(s.whites.size)]
        val x = if (i % 2 == 0) (w[0] - w[4] - 1).toInt() + random.nextInt(3) else random.nextInt(width - 20)
        val y = if (i % 2 == 0) (w[1] - w[4] - 1).toInt() + random.nextInt(3) else random.nextInt(height - 20)
        val there = if (x in 0 until width && y in 0 until height) s.template[y * width + x] else 0
        val shade = when (random.nextInt(3)) {
          0 -> pens[random.nextInt(pens.size)]
          1 -> softShades[random.nextInt(softShades.size)]
          else -> if (there in softShades || there in pens) there else softShades[random.nextInt(softShades.size)]
        }
        val step = if (random.nextBoolean()) 1 to 0 else 0 to 1
        for (k in 0 until 16) {
          val px = x + k * step.first
          val py = y + k * step.second
          if (px !in 0 until width || py !in 0 until height) continue
          old[py * width + px] = shade
          new[py * width + px] = shade
          places.add(px to py)
        }
      }
      // Prefer a pixel that lies where the template has the same shade, the hardest to tell apart.
      val hard = places.filter { (x, y) -> s.template[y * width + x] == old[y * width + x] }
      val (x, y) = if (hard.isNotEmpty() && random.nextBoolean()) hard[random.nextInt(hard.size)] else places[random.nextInt(places.size)]
      for (j in max(0, y - 1)..min(height - 1, y + 1)) for (i in max(0, x - 1)..min(width - 1, x + 1)) new[j * width + i] = 0
      if (old[y * width + x] in pens && s.template[y * width + x] == old[y * width + x]) penOnItsColour++
      if (old[y * width + x] !in pens && s.template[y * width + x].toInt() != 0 && !unseeable(s, old, x, y)) softOnOtherTemplateInk++
      val found = look(s, old, new).missing > 0
      if (!found) unseen++
      assertTrue("page $n at $x,$y", found || unseeable(s, old, x, y))
    }
    // The exception is real, and the cases beside it were tried.
    assertTrue("$unseen $penOnItsColour $softOnOtherTemplateInk", unseen > 0 && penOnItsColour > 50 && softOnOtherTemplateInk > 50)
  }
}
