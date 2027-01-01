package com.comicpanels

import java.io.File
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder

class NoteAppendTest {
  @get:Rule val folder = TemporaryFolder()

  private val old = "noteSN_FILE_VER and what it held, tail1234".toByteArray()
  private val end = old.copyOfRange(old.size - 8, old.size)
  private val data = "the added blocks and a new footer".toByteArray()
  private val start = data.copyOfRange(0, 10)

  private fun note(bytes: ByteArray = old): File = folder.newFile().apply { writeBytes(bytes) }

  private fun append(file: File, length: Int = old.size, last: ByteArray = end) = NoteAppend.append(file, length.toLong(), last, data)

  private fun cut(file: File, length: Int = old.size, last: ByteArray = end, first: ByteArray = start, added: Int = data.size, size: Long = file.length()) =
    NoteAppend.cut(file, length.toLong(), last, first, added.toLong(), size)

  @Test fun addsAtTheEndOfTheFileAsRead() {
    val file = note()
    assertTrue(append(file))
    assertArrayEquals(old + data, file.readBytes())
  }

  @Test fun addsNothingToAFileOfAnotherLength() {
    val longer = old + "x".toByteArray()
    for (bytes in listOf(longer, old.copyOfRange(0, old.size - 1))) {
      val file = note(bytes)
      assertFalse(append(file))
      assertArrayEquals(bytes, file.readBytes())
    }
  }

  @Test fun addsNothingWhenTheFileEndsAnotherWay() {
    val other = old.copyOf().also { it[it.size - 1] = 0 }
    val file = note(other)
    assertFalse(append(file))
    assertArrayEquals(other, file.readBytes())
  }

  @Test fun addsNothingWithoutAnEndToCompareOrAFile() {
    assertFalse(append(note(), last = ByteArray(0)))
    assertFalse(append(File(folder.root, "none")))
    assertFalse(File(folder.root, "none").exists())
  }

  @Test fun cutsAWholeWriteAndOneThatBrokeOff() {
    for (held in listOf(data.size, 12, 3)) {
      val file = note(old + data.copyOfRange(0, held))
      assertTrue(cut(file))
      assertArrayEquals(old, file.readBytes())
    }
  }

  @Test fun cutsNothingFromAFileThatIsNoLongerAsLongAsItWasLookedAt() {
    val bytes = old + data.copyOfRange(0, 12)
    val file = note(bytes)
    for (size in listOf(bytes.size - 1L, bytes.size + 1L)) {
      assertFalse(cut(file, size = size))
      assertArrayEquals(bytes, file.readBytes())
    }
  }

  @Test fun cutsAWriteThatAPowerLossLeftAsZeros() {
    for ((sent, zeros) in listOf(0 to 1, 0 to data.size, 3 to 20, 10 to data.size - 10)) {
      val file = note(old + data.copyOfRange(0, sent) + ByteArray(zeros))
      assertTrue(cut(file))
      assertArrayEquals(old, file.readBytes())
    }
  }

  @Test fun cutsNothingWithMoreThanZerosAfterTheSentBytes() {
    val long = ByteArray(200000).also { it[it.size - 1] = 1 }
    for (bytes in listOf(old + ByteArray(data.size + 1), old + data.copyOfRange(0, 3) + ByteArray(5) + byteArrayOf(7), old + long)) {
      val file = note(bytes)
      assertFalse(cut(file, added = if (bytes.size - old.size > 1000) 1000000 else data.size))
      assertArrayEquals(bytes, file.readBytes())
    }
  }

  @Test fun cutsNothingThatIsNotTheBeginningOfWhatWasSent() {
    for (bytes in listOf(old + "another save of the note app".toByteArray(), old + data + "and more".toByteArray(), old)) {
      val file = note(bytes)
      assertFalse(cut(file))
      assertArrayEquals(bytes, file.readBytes())
    }
  }

  @Test fun cutsNothingWhenTheOldPartEndsAnotherWay() {
    val changed = old.copyOf().also { it[it.size - 2] = 0 } + data
    val file = note(changed)
    assertFalse(cut(file))
    assertFalse(cut(file, last = ByteArray(0)))
    assertFalse(cut(file, first = ByteArray(0)))
    assertArrayEquals(changed, file.readBytes())
  }

  @Test fun copiesOverTheLastBackupAndLeavesNoPartBehind() {
    val source = note()
    val backup = File(folder.root, "note-backup.bak").apply { writeText("the last one") }
    File(backup.path + ".tmp").writeText("left over")
    assertTrue(NoteAppend.copy(source, backup, true))
    assertArrayEquals(old, backup.readBytes())
    assertFalse(File(backup.path + ".tmp").exists())
  }

  @Test fun aCopyThatFailsKeepsTheLastBackup() {
    val backup = File(folder.root, "note-backup.bak").apply { writeText("the last one") }
    assertFalse(NoteAppend.copy(File(folder.root, "none"), backup, true))
    // A folder at the name of the part file: the copy cannot be written.
    File(backup.path + ".tmp").apply { mkdir(); File(this, "x").writeText("x") }
    assertTrue(runCatching { NoteAppend.copy(note(), backup, true) }.isFailure)
    assertTrue(backup.readText() == "the last one")
  }

  @Test fun copiesTheOtherWayOnlyToANameThatIsFree() {
    val backup = note()
    val taken = File(folder.root, "taken.note").apply { writeText("mine") }
    assertFalse(NoteAppend.copy(backup, taken, false))
    assertTrue(taken.readText() == "mine")
    val free = File(folder.root, "free.note")
    // A file of the user's with the name a working file would have is left alone.
    val beside = File(folder.root, "free.note.tmp").apply { writeText("also mine") }
    assertTrue(NoteAppend.copy(backup, free, false))
    assertArrayEquals(old, free.readBytes())
    assertTrue(beside.readText() == "also mine")
    assertTrue(folder.root.list()!!.none { it.startsWith("cp-") })
  }

  @Test fun aRefusedDeleteDoesNotMakeAGoodCopyAFailure() {
    val refused = { _: File -> throw SecurityException("no DELETE permission") }
    val backup = note()
    val free = File(folder.root, "free.note")
    assertTrue(NoteAppend.copy(backup, free, false, refused))
    assertArrayEquals(old, free.readBytes())
    // A copy that fails all the same says so, and what it leaves takes no room: the name was taken while it was copied.
    val taken = object : File(folder.root, "late.note") {
      var asked = 0
      override fun exists() = asked++ > 0
    }
    assertFalse(NoteAppend.copy(backup, taken, false, refused))
    assertTrue(folder.root.listFiles()!!.filter { it.name.startsWith("cp-") }.all { it.length() == 0L })
  }
}
