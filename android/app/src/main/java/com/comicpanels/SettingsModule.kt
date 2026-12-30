package com.comicpanels

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File
import java.util.concurrent.Executors

/**
 * Reads and writes the one small text file that holds the settings used last (TASK-0143). Both run off the JS thread, one
 * after the other, so a write never delays a tap. A write goes to a file beside it first and then takes its name, so the
 * file is never half written.
 */
class SettingsModule(context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
  private val worker = Executors.newSingleThreadExecutor()

  override fun getName(): String = "ComicPanelsSettings"

  /** Resolves the text of the file, or null when there is no file or it is too large to be one of ours. */
  @ReactMethod
  fun read(path: String, promise: Promise) {
    worker.execute {
      try {
        val file = File(path)
        promise.resolve(if (file.isFile && file.length() <= MAX_BYTES) file.readText() else null)
      } catch (t: Throwable) {
        promise.reject("E_SETTINGS_READ", t.message ?: t.toString(), t)
      }
    }
  }

  @ReactMethod
  fun write(path: String, text: String, promise: Promise) {
    worker.execute {
      try {
        val part = File("$path.part")
        part.writeText(text)
        check(part.renameTo(File(path))) { "could not rename to $path" }
        promise.resolve(true)
      } catch (t: Throwable) {
        promise.reject("E_SETTINGS_WRITE", t.message ?: t.toString(), t)
      }
    }
  }

  private companion object {
    const val MAX_BYTES = 10_000L
  }
}
