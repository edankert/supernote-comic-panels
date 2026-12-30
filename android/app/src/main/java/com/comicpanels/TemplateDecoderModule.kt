package com.comicpanels

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.util.Base64
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import java.io.File

/**
 * Decodes the template picture natively. Android's own PNG decoder replaces the JavaScript unpack and row unfilter,
 * which took about 25 s on the tablet (TASK-0008). The ink rule is the one in src/pixels.ts: a pixel is ink when its
 * alpha is above 128 and 299r + 587g + 114b is below 128000; a cell of cell x cell pixels is ink when any pixel in it is.
 */
class TemplateDecoderModule(context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {

  override fun getName(): String = "ComicPanelsTemplateDecoder"

  /**
   * Resolves { width, height, cols, rows, cell, bits, ms }. "bits" is a base64 string: cell index i = row * cols + col
   * is bit (i % 8) of byte (i / 8), counting from the lowest bit (src/pixels.ts, unpackInkBits, reads it back).
   * With cell 1 the answer is every ink pixel. With a larger cell it is the walls: template ink thinner than
   * TEMPLATE_WALL_MIN_THICKNESS_PX or shorter than TEMPLATE_WALL_MIN_LENGTH_PX is left out (InkCells.packWalls), and
   * "wallMs" says how long that took.
   */
  @ReactMethod
  fun inkMapFromPng(path: String, cell: Int, promise: Promise) {
    // Off the JS thread: the decode takes a moment and the screen must keep redrawing.
    Thread {
      try {
        promise.resolve(decode(path, cell))
      } catch (t: Throwable) {
        promise.reject("E_TEMPLATE_DECODE", t.message ?: t.toString(), t)
      }
    }.start()
  }

  /**
   * Resolves the time each file was last changed, in ms since 1970, in the order of the paths, and 0 for a file that is
   * not there. The Templates page lists the newest first; the file list of sn-plugin-lib gives no time (TASK-0122).
   */
  @ReactMethod
  fun modifiedTimes(paths: ReadableArray, promise: Promise) {
    try {
      val times = Arguments.createArray()
      for (i in 0 until paths.size()) {
        times.pushDouble(File(paths.getString(i) ?: "").lastModified().toDouble())
      }
      promise.resolve(times)
    } catch (t: Throwable) {
      promise.reject("E_MODIFIED_TIMES", t.message ?: t.toString(), t)
    }
  }

  /**
   * Compares two page pictures (PageCompare) and resolves { missing, extra, count, left, top, right, bottom, ms }.
   * "areas" are segments [x1, y1, x2, y2, half width] in which the new picture may have more ink; "leftOutPath" is '' or a
   * picture whose ink may be missing from the new one. `templatePath` ("" for none) and `whites` allow a soft edge of the old
   * template to be missing beside a white line. Rejects when a page picture or "leftOutPath" cannot be read or their sizes differ; a
   * template picture like that is left out, and "templateUnused" says why ("" when it was used or none was given).
   */
  @ReactMethod
  fun comparePages(oldPath: String, newPath: String, areas: ReadableArray, leftOutPath: String, hidden: ReadableArray, templatePath: String, whites: ReadableArray, promise: Promise) {
    Thread {
      try {
        val started = System.nanoTime()
        val exempt = numbers(areas, 5)
        val pairs = numbers(hidden, 10)
        val edges = numbers(whites, 5)
        val old = inkOfPage(oldPath)
        val new = inkOfPage(newPath)
        val leftOut = if (leftOutPath.isEmpty()) null else inkOfPage(leftOutPath)
        require(old.first == new.first && old.second == new.second && (leftOut == null || (leftOut.first == old.first && leftOut.second == old.second))) { "the pictures differ in size" }
        val template = if (templatePath.isEmpty()) null else PageCompare.templateInk(old.first, old.second) { inkOfPage(templatePath) }
        val result = PageCompare.compare(old.third, new.third, old.first, old.second, exempt, leftOut?.third, pairs, template?.ink, edges)
        promise.resolve(
          Arguments.createMap().apply {
            putInt("missing", result.missing)
            putInt("extra", result.extra)
            putInt("count", result.count)
            putInt("left", result.left)
            putInt("top", result.top)
            putInt("right", result.right)
            putInt("bottom", result.bottom)
            putDouble("ms", (System.nanoTime() - started) / 1_000_000.0)
            putInt("oldInk", result.oldInk)
            putInt("newInk", result.newInk)
            putInt("allowedMissing", result.allowedMissing)
            putInt("allowedExtra", result.allowedExtra)
            putString("templateUnused", template?.unused ?: "")
          },
        )
      } catch (t: Throwable) {
        promise.reject("E_COMPARE_PAGES", t.message ?: t.toString(), t)
      }
    }.start()
  }

  private fun numbers(rows: ReadableArray, count: Int): List<DoubleArray> =
    (0 until rows.size()).map { i ->
      val row = rows.getArray(i)!!
      DoubleArray(count) { row.getDouble(it) }
    }

  /** How much ink a picture has, and along each segment the share that has ink (`PageCompare.inkAlong`). */
  @ReactMethod
  fun inkAlong(path: String, segments: ReadableArray, promise: Promise) {
    Thread {
      try {
        val page = inkOfPage(path)
        val found = PageCompare.inkAlong(page.third, page.first, page.second, numbers(segments, 4))
        promise.resolve(
          Arguments.createMap().apply {
            putInt("ink", found.ink)
            putArray("along", Arguments.createArray().apply { found.shares.forEach { pushDouble(it) } })
          },
        )
      } catch (t: Throwable) {
        promise.reject("E_INK_ALONG", t.message ?: t.toString(), t)
      }
    }.start()
  }

  /** Width, height and the ink of a picture (one byte per pixel, its shade as PageCompare says), decoded a band at a time. */
  private fun inkOfPage(path: String): Triple<Int, Int, ByteArray> {
    val options = BitmapFactory.Options().apply {
      inPreferredConfig = Bitmap.Config.ARGB_8888
      inPremultiplied = false
    }
    val bitmap = BitmapFactory.decodeFile(path, options) ?: throw IllegalStateException("BitmapFactory could not decode " + path)
    try {
      val width = bitmap.width
      val height = bitmap.height
      val band = 64
      val pixels = IntArray(width * band)
      val ink = ByteArray(width * height)
      var y0 = 0
      while (y0 < height) {
        val n = minOf(band, height - y0)
        bitmap.getPixels(pixels, 0, width, 0, y0, width, n)
        PageCompare.inkRows(pixels, width, y0, n, ink)
        y0 += n
      }
      return Triple(width, height, ink)
    } finally {
      bitmap.recycle()
    }
  }

  private fun decode(path: String, cell: Int) = run {
    require(cell > 0) { "cell must be positive" }
    val started = System.nanoTime()
    val options = BitmapFactory.Options().apply {
      inPreferredConfig = Bitmap.Config.ARGB_8888
      inPremultiplied = false
    }
    val bitmap = BitmapFactory.decodeFile(path, options) ?: throw IllegalStateException("BitmapFactory could not decode " + path)
    try {
      val width = bitmap.width
      val height = bitmap.height
      val cols = InkCells.cellsAcross(width, cell)
      val rows = InkCells.cellsAcross(height, cell)
      val band = 64
      val pixels = IntArray(width * band)
      var wallMs = -1.0
      val bytes: ByteArray
      if (cell == 1) {
        bytes = ByteArray(InkCells.byteCount(width, height, cell))
        var y0 = 0
        while (y0 < height) {
          val n = minOf(band, height - y0)
          bitmap.getPixels(pixels, 0, width, 0, y0, width, n)
          InkCells.packRows(pixels, width, y0, n, cell, bytes)
          y0 += n
        }
      } else {
        // An upright run of 48 px crosses the bands, so the whole picture's ink is kept (one byte per pixel) first.
        val ink = ByteArray(width * height)
        var y0 = 0
        while (y0 < height) {
          val n = minOf(band, height - y0)
          bitmap.getPixels(pixels, 0, width, 0, y0, width, n)
          InkCells.inkRows(pixels, width, y0, n, ink)
          y0 += n
        }
        val wallStarted = System.nanoTime()
        bytes = InkCells.packWalls(ink, width, height, cell)
        wallMs = (System.nanoTime() - wallStarted) / 1_000_000.0
      }
      Arguments.createMap().apply {
        putInt("width", width)
        putInt("height", height)
        putInt("cols", cols)
        putInt("rows", rows)
        putInt("cell", cell)
        putString("bits", Base64.encodeToString(bytes, Base64.NO_WRAP))
        putDouble("ms", (System.nanoTime() - started) / 1_000_000.0)
        if (wallMs >= 0) putDouble("wallMs", wallMs)
      }
    } finally {
      bitmap.recycle()
    }
  }
}
