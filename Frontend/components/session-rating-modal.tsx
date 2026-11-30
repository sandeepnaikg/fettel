import { Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'

import { workspaceColors as colors, workspaceHeading } from '@/constants/workspace-theme'
import { useAppContext } from '@/context/AppContext'

const moods = [
  { label: 'Challenging', value: '😵', icon: 'cloud-outline' },
  { label: 'Okay', value: '😐', icon: 'remove-circle-outline' },
  { label: 'Good', value: '😄', icon: 'sunny-outline' },
] as const

export function SessionRatingModal({ visible, durationMinutes, onClose }: {
  visible: boolean
  durationMinutes: number
  onClose: () => void
}) {
  const { logMood } = useAppContext()

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.duration}>{durationMinutes} min completed</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Close reflection" style={styles.close} onPress={onClose}>
              <Ionicons name="close" size={22} color={colors.primary} />
            </Pressable>
          </View>
          <Text accessibilityRole="header" style={styles.title}>How did it go?</Text>
          <View style={styles.options}>
            {moods.map(({ label, value, icon }) => (
              <Pressable key={value} accessibilityRole="button" accessibilityLabel={label} style={styles.option} onPress={() => {
                logMood(value)
                onClose()
              }}>
                <Ionicons name={icon} size={23} color={colors.primary} />
                <Text style={styles.label}>{label}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable accessibilityRole="button" style={styles.cta} onPress={() => {
            onClose()
            router.push({ pathname: '/flashcards', params: { section: 'create' } })
          }}>
            <Ionicons name="create-outline" size={19} color={colors.onAction} />
            <Text style={styles.ctaText}>Save a note or make cards</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, padding: 18, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(23,17,14,0.72)' },
  card: { width: '100%', maxWidth: 420, padding: 18, borderRadius: 24, gap: 12, backgroundColor: colors.canvas, borderWidth: 1, borderColor: colors.border },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  duration: { color: colors.primary, fontSize: 14, fontWeight: '700' },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { ...workspaceHeading, fontSize: 29, lineHeight: 37 },
  options: { flexDirection: 'row', gap: 6 },
  option: { flex: 1, minHeight: 68, paddingHorizontal: 3, paddingVertical: 8, borderRadius: 13, alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: colors.surfaceSoft },
  label: { color: colors.ink, fontSize: 13, fontWeight: '700', textAlign: 'center' },
  cta: { flexDirection: 'row', minHeight: 48, paddingHorizontal: 10, gap: 6, borderRadius: 999, backgroundColor: colors.action, alignItems: 'center', justifyContent: 'center' },
  ctaText: { color: colors.onAction, fontSize: 14, fontWeight: '700' },
})
