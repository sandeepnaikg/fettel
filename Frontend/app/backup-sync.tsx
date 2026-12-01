import { useRef, useState, type ComponentProps } from 'react'
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import * as DocumentPicker from 'expo-document-picker'
import { File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'

import { HeaderNavButton } from '@/components/header-nav-button'
import { WorkspaceBackdrop } from '@/components/workspace-appearance'
import { STORAGE_KEY_MARKET_STATE, restoreLocalCollections } from '@/constants/storage'
import { workspaceColors as colors, workspaceContent, workspaceHeading } from '@/constants/workspace-theme'
import { useAppContext } from '@/context/AppContext'
import { prepareKnowledgeSnapshot, useMarketContext } from '@/context/MarketContext'
import { createStudyBackup, MAX_BACKUP_BYTES, readStudyBackup } from '@/lib/study-backup'

type Backup = NonNullable<ReturnType<typeof readStudyBackup>>

function BackupButton({ icon, label, onPress, disabled, primary }: {
  icon: ComponentProps<typeof Ionicons>['name']
  label: string
  onPress: () => void
  disabled?: boolean
  primary?: boolean
}) {
  const color = primary ? colors.onAction : colors.ink
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled}
      style={[styles.button, primary && styles.primary, disabled && styles.disabled]}>
      <Ionicons name={icon} size={17} color={color} accessible={false} />
      <Text style={[styles.buttonText, { color }]}>{label}</Text>
    </Pressable>
  )
}

export default function BackupScreen() {
  const { isAppLoaded, getStudyProgressSnapshot, prepareStudyProgressRestore } = useAppContext()
  const { isLibraryLoaded, exportKnowledgeSnapshot, applyPreparedKnowledgeRestore, prepareLegacyFlashcardRestore } = useMarketContext()
  const [status, setStatus] = useState('')
  const [running, setRunning] = useState(false)
  const [pasteOpen, setPasteOpen] = useState(false)
  const [text, setText] = useState('')
  const [candidate, setCandidate] = useState<Backup | null>(null)
  const pending = useRef(false)
  const disabled = !isAppLoaded || !isLibraryLoaded || running

  const run = async (action: () => Promise<void>) => {
    if (pending.current || disabled) return
    pending.current = true
    setRunning(true)
    setStatus('')
    try {
      await action()
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'The backup operation couldn’t finish.')
    } finally {
      pending.current = false
      setRunning(false)
    }
  }

  const reviewBackup = (raw: string) => {
    setCandidate(null)
    const parsed = readStudyBackup(raw)
    if (!parsed) {
      setStatus('Choose a valid Sage Mode backup under 12 MB.')
      return
    }
    if (parsed.knowledge) {
      const prepared = prepareKnowledgeSnapshot(parsed.knowledge)
      if (!prepared.ok) {
        setStatus(prepared.message)
        return
      }
    }
    setStatus('')
    setCandidate(parsed)
  }

  const exportFile = () => run(async () => {
    const contents = createStudyBackup(getStudyProgressSnapshot(), exportKnowledgeSnapshot())
    const name = `sage-mode-backup-${new Date().toISOString().slice(0, 10)}.json`
    if (Platform.OS === 'web') {
      const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }))
      const download = document.createElement('a')
      download.href = url
      download.download = name
      download.click()
      setTimeout(() => URL.revokeObjectURL(url), 1_000)
      setStatus('Backup downloaded.')
      return
    }
    if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is unavailable on this device.')
    const file = new File(Paths.cache, name)
    file.create({ overwrite: true })
    file.write(contents)
    try {
      await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Save study backup' })
    } finally {
      try { if (file.exists) file.delete() } catch {}
    }
  })

  const selectBackup = () => run(async () => {
    const selected = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain'], copyToCacheDirectory: true })
    if (selected.canceled) return
    const asset = selected.assets[0]
    if (asset.size !== undefined && asset.size > MAX_BACKUP_BYTES) throw new Error('Choose a backup under 12 MB.')
    const contents = Platform.OS === 'web'
      ? await (asset.file ? asset.file.text() : fetch(asset.uri).then((response) => response.text()))
      : await new File(asset.uri).text()
    reviewBackup(contents)
  })

  const restore = () => run(async () => {
    if (!candidate) return
    const progress = candidate.progress ? prepareStudyProgressRestore(candidate.progress) : undefined
    const entries: [string, string][] = [...(progress?.entries ?? [])]
    let library: string | undefined
    if (candidate.knowledge) {
      const prepared = prepareKnowledgeSnapshot(candidate.knowledge)
      if (!prepared.ok) throw new Error(prepared.message)
      library = prepared.storageValue
    } else if (candidate.legacyDecks) {
      library = prepareLegacyFlashcardRestore(candidate.legacyDecks)
    }
    if (library) entries.push([STORAGE_KEY_MARKET_STATE, library])
    try {
      await restoreLocalCollections(entries)
    } catch {
      throw new Error('Couldn’t save the restored backup to this device. Free up space and try again.')
    }
    progress?.apply()
    if (library) applyPreparedKnowledgeRestore(library)
    setCandidate(null)
    setPasteOpen(false)
    setText('')
    setStatus('Study backup restored on this device.')
  })

  return (
    <SafeAreaView style={styles.root}>
      <WorkspaceBackdrop />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <HeaderNavButton icon="arrow-back" fallbackHref="/settings" />
          <Text accessibilityRole="header" style={styles.title}>Local backup</Text>
        </View>
        <View style={styles.card}>
          <Text accessibilityRole="header" style={styles.heading}>Save your study work</Text>
          <Text style={styles.body}>Export tasks, focus history, exam progress, notes, decks and card reviews to a JSON file. The file can contain personal study material, so store it somewhere private.</Text>
          <Text style={styles.body}>You choose where the file goes. Backup files exclude sign-in details, Tara conversations and recording files.</Text>
          <BackupButton icon="download-outline" label="Export backup file" onPress={() => { void exportFile() }} disabled={disabled} primary />
        </View>
        <View style={styles.card}>
          <Text accessibilityRole="header" style={styles.heading}>Restore a backup</Text>
          <Text style={styles.body}>Choose a Sage Mode backup and check what it contains before restoring. Export a current backup first if you want to keep both copies.</Text>
          <BackupButton icon="folder-open-outline" label="Choose backup file" onPress={() => { void selectBackup() }} disabled={disabled} />
          <BackupButton icon="clipboard-outline" label={pasteOpen ? 'Hide JSON input' : 'Paste backup JSON'}
            onPress={() => setPasteOpen(!pasteOpen)} disabled={disabled} />
          {pasteOpen && (
            <>
              <TextInput accessibilityLabel="Backup JSON" placeholder="Paste backup JSON" placeholderTextColor={colors.inkSoft}
                style={styles.input} value={text} onChangeText={(next) => { setText(next); setCandidate(null) }} editable={!running} multiline />
              <BackupButton icon="checkmark-outline" label="Check backup" onPress={() => reviewBackup(text.trim())} disabled={disabled || !text.trim()} />
            </>
          )}
        </View>
        {candidate && (
          <View style={styles.card}>
            <Text accessibilityRole="header" style={styles.heading}>Ready to restore</Text>
            {candidate.progress && (
              <Text style={styles.body}>{candidate.progress.tasks.length} tasks and {candidate.progress.sessionHistory.length} days of focus history.</Text>
            )}
            <Text style={styles.body}>{candidate.legacyDecks
              ? 'Your progress will replace the matching data on this device. Older decks will be added to your current library.'
              : candidate.progress
                ? 'This will replace the study progress and library on this device with the contents of the backup.'
                : 'This will replace the study library on this device with the contents of the backup.'}</Text>
            <BackupButton icon="checkmark-outline" label={running ? 'Restoring…' : 'Restore backup'} onPress={() => { void restore() }} disabled={disabled} primary />
            <BackupButton icon="close-outline" label="Cancel restore" onPress={() => setCandidate(null)} disabled={running} />
          </View>
        )}
        {!!status && <Text accessibilityLiveRegion="polite" style={styles.body}>{status}</Text>}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  content: { ...workspaceContent, gap: 15 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { ...workspaceHeading, flex: 1, fontSize: 30, lineHeight: 37 },
  card: { backgroundColor: colors.surface, borderRadius: 22, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 10 },
  heading: { ...workspaceHeading, fontSize: 23, lineHeight: 29 },
  body: { fontSize: 14, lineHeight: 20, color: colors.inkSoft },
  button: { minHeight: 46, borderRadius: 15, backgroundColor: colors.surfaceRaised, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 12 },
  primary: { backgroundColor: colors.action },
  disabled: { opacity: 0.5 },
  buttonText: { fontWeight: '700', fontSize: 14 },
  input: { minHeight: 100, color: colors.ink, backgroundColor: colors.canvas, borderColor: colors.border, borderWidth: 1, borderRadius: 12, padding: 10, textAlignVertical: 'top' },
})
