package com.comicpanels

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** Runs on a computer: cd android && ./gradlew :app:testDebugUnitTest. Only BitmapFactory stays tablet-only. */
class PageCompareTest {
  private val width = 200
  private val height = 100

  private fun page(vararg ink: Pair<Int, Int>): ByteArray {
    val out = ByteArray(width * height)
    for ((x, y) in ink) out[y * width + x] = 1
    return out
  }

  private fun compare(old: ByteArray, new: ByteArray, exempt: List<DoubleArray> = emptyList(), leftOut: ByteArray? = null) =
    PageCompare.compare(old, new, width, height, exempt, leftOut)

  @Test
  fun inkIsAllButNearlyWhite() {
    assertTrue(PageCompare.isInk(0xFF000000.toInt()))
    assertTrue(PageCompare.isInk(0xFFC9C9C9.toInt()))
    assertFalse(PageCompare.isInk(0xFFFEFEFE.toInt()))
    assertFalse(PageCompare.isInk(0x00000000))
  }

  @Test
  fun onePixelOffIsTheSame() {
    val result = compare(page(10 to 10), page(11 to 11))
    assertEquals(0, result.missing + result.extra)
  }

  // Shades from 128 on are negative numbers in a signed byte: each place that asks "is this ink" is tried with one.
  private fun grey(vararg ink: Pair<Int, Int>): ByteArray = page(*ink).also { for ((x, y) in ink) it[y * width + x] = 191.toByte() }

  @Test
  fun aPaleInkOnePxAwayCounts() {
    val result = compare(page(10 to 10, 50 to 50), grey(11 to 11, 51 to 51))
    assertEquals(0, result.missing + result.extra)
  }

  @Test
  fun paleInkIsCountedAsInkOfEachPicture() {
    val result = compare(grey(10 to 10), grey(100 to 50, 120 to 50))
    assertEquals(listOf(1, 2, 1, 2), listOf(result.oldInk, result.newInk, result.missing, result.extra))
  }

  @Test
  fun paleInkOfTheLeftOutBackgroundMayBeGone() {
    assertEquals(0, compare(page(30 to 30), page(), leftOut = grey(30 to 30)).missing)
  }

  @Test
  fun paleTemplateInkIsInkForAPalePixel() {
    assertEquals(0, edge(faint(*corners), grey(*corners)).missing)
  }

  @Test
  fun paleInkAlongASegmentIsCounted() {
    val found = PageCompare.inkAlong(grey(*(0..100).map { it to 51 }.toTypedArray()), width, height, listOf(doubleArrayOf(0.0, 50.0, 100.0, 50.0)))
    assertEquals(101, found.ink)
    assertEquals(1.0, found.shares[0], 0.0)
  }

  @Test
  fun countsBothWaysAndNamesTheWorstSquare() {
    val result = compare(page(10 to 10, 150 to 80, 151 to 82), page(10 to 10, 100 to 5))
    assertEquals(2, result.missing)
    assertEquals(1, result.extra)
    assertEquals(listOf(2, 150, 80, 151, 82), listOf(result.count, result.left, result.top, result.right, result.bottom))
  }

  @Test
  fun newInkUnderAGapLineIsAllowedButNoLostInk() {
    val gap = listOf(doubleArrayOf(0.0, 50.0, 199.0, 50.0, 5.0))
    assertEquals(0, compare(page(), page(30 to 52), gap).extra)
    assertEquals(1, compare(page(), page(30 to 60), gap).extra)
    assertEquals(1, compare(page(30 to 52), page(), gap).missing)
  }

  @Test
  fun lostInkIsAllowedOnlyWhereAWhiteMarkAndTheUsersBorderBothLie() {
    // A mark 3 px wide on each side over the left half of a border 6 px on each side.
    val hidden = listOf(doubleArrayOf(0.0, 50.0, 100.0, 50.0, 3.0, 0.0, 50.0, 199.0, 50.0, 6.0))
    val result = PageCompare.compare(page(30 to 52, 30 to 55, 150 to 50), page(), width, height, emptyList(), null, hidden)
    assertEquals(2, result.missing)
    assertEquals(1, result.allowedMissing)
    assertEquals(3, result.oldInk)
    assertEquals(0, result.newInk)
  }

  @Test
  fun inkAlongASegmentIsCounted() {
    val ink = page(*(0..100).map { it to 51 }.toTypedArray())
    val found = PageCompare.inkAlong(ink, width, height, listOf(doubleArrayOf(0.0, 50.0, 100.0, 50.0), doubleArrayOf(0.0, 50.0, 199.0, 50.0), doubleArrayOf(0.0, 80.0, 199.0, 80.0)))
    assertEquals(101, found.ink)
    assertEquals(1.0, found.shares[0], 0.0)
    assertEquals(0.5, found.shares[1], 0.05)
    assertEquals(0.0, found.shares[2], 0.0)
  }

  @Test
  fun inkOfTheLeftOutBackgroundMayBeGone() {
    assertEquals(0, compare(page(30 to 30), page(), leftOut = page(30 to 30)).missing)
  }

  // On 2026-12-29 a page was kept for 2 pixels of the light grey edge (227) of an old template border, at the two ends of a
  // white gap, where the round end of the new white covers 1 pixel more (TASK-0152). Here is that white line and those two
  // pixels, moved left and up: 40 px long, 11 px wide (6 to a side, rounded up), the pixels 5 px from its ends.
  private val white = listOf(doubleArrayOf(20.0, 50.0, 60.0, 50.0, 6.0))
  private val corners = arrayOf(17 to 54, 63 to 54)

  private val soft = 227.toByte()

  private fun faint(vararg ink: Pair<Int, Int>): ByteArray = page(*ink).also { for ((x, y) in ink) it[y * width + x] = soft }

  private fun edge(old: ByteArray, template: ByteArray?, lines: List<DoubleArray> = white) =
    PageCompare.compare(old, page(), width, height, emptyList(), null, emptyList(), template, lines)

  @Test
  fun aPictureKeepsTheShadeOfItsInk() {
    val pixels = intArrayOf(0xFF000000.toInt(), 0xFF9D9D9D.toInt(), 0xFFC9C9C9.toInt(), 0xFFE3E3E3.toInt(), 0xFFFFFFFF.toInt())
    val out = ByteArray(5)
    PageCompare.inkRows(pixels, 5, 0, 1, out)
    assertEquals(listOf(1, 157, 201, 227, 0), out.map { it.toInt() and 255 })
  }

  @Test
  fun theSoftEdgeOfAnOldBorderBesideAWhiteLineMayBeGone() {
    val result = edge(faint(*corners), faint(*corners))
    assertEquals(0, result.missing)
    assertEquals(2, result.allowedMissing)
  }

  @Test
  fun aPaleSoftEdgeMayBeGoneThoughTheTemplatePictureHasAnotherShade() {
    // TASK-0152: whether the page picture and the template picture give a soft pixel the same shade was never seen.
    for (other in listOf(100, 230)) {
      val template = faint(*corners).also { for ((x, y) in corners) it[y * width + x] = other.toByte() }
      val result = edge(faint(*corners), template)
      assertEquals(0, result.missing)
      assertEquals(2, result.allowedMissing)
    }
  }

  @Test
  fun inkOfTheDrawingAtTheSamePlaceMayNotBeGone() {
    // The template has no ink there, so what is gone is drawing.
    assertEquals(2, edge(faint(*corners), page()).missing)
    // The template has its soft edge there, and a pen lies on it: its shade is not the template's.
    assertEquals(2, edge(page(*corners), faint(*corners)).missing)
    assertEquals(2, edge(page(*corners), page(*corners)).missing)
  }

  @Test
  fun templateInkAwayFromTheEdgeOfTheWhiteMayNotBeGone() {
    // 3 px past the round end and past the side, and well inside the white, where only something on top of it can show.
    val places = arrayOf(11 to 50, 40 to 59, 40 to 50, 40 to 54)
    assertEquals(4, edge(faint(*places), faint(*places)).missing)
    // 2 px past the side of the white is still its edge.
    assertEquals(0, edge(faint(40 to 58), faint(40 to 58)).missing)
  }

  @Test
  fun noTemplatePictureOrNoWhiteLineAllowsNothing() {
    assertEquals(2, edge(faint(*corners), null).missing)
    assertEquals(2, edge(faint(*corners), faint(*corners), emptyList()).missing)
  }

  @Test
  fun aTemplatePictureOfThePageSizeIsUsed() {
    val ink = faint(*corners)
    val template = PageCompare.templateInk(width, height) { Triple(width, height, ink) }
    assertTrue(template.ink === ink)
    assertEquals("", template.unused)
  }

  @Test
  fun aTemplatePictureOfAnotherSizeIsNotUsed() {
    // The same number of pixels, the other way round: the size of the ink alone would not tell.
    val template = PageCompare.templateInk(width, height) { Triple(height, width, faint(*corners)) }
    assertEquals(null, template.ink)
    assertEquals("it is $height x $width and the page picture $width x $height", template.unused)
  }

  @Test
  fun aTemplatePictureThatCannotBeReadIsNotUsed() {
    val template = PageCompare.templateInk(width, height) { throw IllegalStateException("could not decode it") }
    assertEquals(null, template.ink)
    assertEquals("could not decode it", template.unused)
  }

  @Test(expected = IllegalArgumentException::class)
  fun picturesOfTwoSizesAreNotCompared() {
    compare(page(), ByteArray(4))
  }
}
