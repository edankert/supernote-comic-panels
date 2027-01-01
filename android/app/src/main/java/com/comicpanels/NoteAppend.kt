package com.comicpanels

import java.io.File
import java.io.FileOutputStream
import java.io.RandomAccessFile

/**
 * What this plugin does with a note file (TASK-0194): copying it as a backup, adding bytes at its end, and cutting a write
 * that was wrong back off. None changes a byte the file had before. The last two do nothing, and answers false, unless the file is as the
 * caller read it.
 */
object NoteAppend {
  /** True when the `end.size` bytes before `length` are `end`. */
  private fun endsAt(file: RandomAccessFile, length: Long, end: ByteArray): Boolean {
    if (end.isEmpty() || length < end.size || file.length() < length) {
      return false
    }
    val there = ByteArray(end.size)
    file.seek(length - end.size)
    file.readFully(there)
    return there.contentEquals(end)
  }

  /**
   * Adds `data` at the end of the file and forces it to the storage, only while the file is `length` long and ends in
   * `end`. A write that fails throws, and may have added a part of `data`.
   */
  fun append(file: File, length: Long, end: ByteArray, data: ByteArray): Boolean {
    if (!file.isFile || data.isEmpty()) {
      return false
    }
    RandomAccessFile(file, "r").use {
      if (it.length() != length || !endsAt(it, length, end)) {
        return false
      }
    }
    FileOutputStream(file, true).use {
      it.write(data)
      it.flush()
      it.fd.sync()
    }
    return true
  }

  /**
   * Copies `source` to `dest` through a file beside it: written, forced to the storage and checked to have the size of the
   * source, and only then given its name, so a copy that fails leaves what `dest` held. False when `dest` exists and
   * `replace` is false, or when there is no `source`. A copy that fails throws; nothing of it stays, or only an empty file where a delete is refused.
   */
  fun copy(source: File, dest: File, replace: Boolean, delete: (File) -> Unit = { it.delete() }): Boolean {
    if (!source.isFile || (!replace && dest.exists())) {
      return false
    }
    // With `replace` false, `dest` lies among the user's files: the working file then gets a name that was free.
    val part = if (replace) File(dest.path + ".tmp").also(delete) else File.createTempFile("cp-", ".tmp", dest.parentFile)
    var named = false
    try {
      source.inputStream().use { from ->
        FileOutputStream(part).use {
          from.copyTo(it, 1 shl 16)
          it.flush()
          it.fd.sync()
        }
      }
      check(part.length() == source.length()) { "the copy has another size" }
      if (!replace && dest.exists()) {
        return false
      }
      named = part.renameTo(dest)
      check(named) { "the copy could not take its name" }
    } finally {
      // Not after the rename: among the user's files the Supernote refuses any delete the user has not allowed, also of a
      // file that is no longer there, and a good copy then looked like a failed one.
      if (!named) {
        discard(part, delete)
      }
    }
    return true
  }

  /** Takes a working file away, or empties it where the Supernote refuses the delete, so that it takes no room. */
  private fun discard(part: File, delete: (File) -> Unit) {
    try {
      delete(part)
    } catch (e: Exception) {
      FileOutputStream(part).close()
    }
  }

  /** Writes `text` to `dest` through a file beside it, so that it is there whole or not at all. */
  fun writeWhole(dest: File, text: String) {
    val part = File(dest.path + ".tmp")
    try {
      FileOutputStream(part).use {
        it.write(text.toByteArray(Charsets.UTF_8))
        it.flush()
        it.fd.sync()
      }
      check(part.renameTo(dest)) { "the file could not take its name" }
    } finally {
      part.delete()
    }
  }

  /** True when every byte from `from` to the end of the file is zero. */
  private fun zerosFrom(file: RandomAccessFile, from: Long): Boolean {
    val part = ByteArray(1 shl 16)
    file.seek(from)
    while (true) {
      val read = file.read(part)
      if (read < 0) {
        return true
      }
      if ((0 until read).any { part[it] != 0.toByte() }) {
        return false
      }
    }
  }

  /**
   * Cuts the file back to `length`, only when it is still `size` long, as the caller saw it, still ends at `length` in
   * `end`, holds more than that and at most `added` bytes more, and what follows begins with `start` (as much of it as the
   * file holds), or with a part of it, or none, and then holds nothing but zeros to its end, as after a power loss
   * (`brokenOff` in note-background.ts has the same rule).
   */
  fun cut(file: File, length: Long, end: ByteArray, start: ByteArray, added: Long, size: Long): Boolean {
    if (!file.isFile || start.isEmpty()) {
      return false
    }
    RandomAccessFile(file, "rw").use {
      val now = it.length()
      if (now != size || now <= length || now > length + added || !endsAt(it, length, end)) {
        return false
      }
      val there = ByteArray(minOf(start.size.toLong(), now - length).toInt())
      it.seek(length)
      it.readFully(there)
      val same = there.indices.firstOrNull { i -> there[i] != start[i] }
      if (same != null && !zerosFrom(it, length + same)) {
        return false
      }
      it.setLength(length)
      it.fd.sync()
    }
    return true
  }
}
