import { useState } from 'react'
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

import { workspaceColors as colors, workspaceHeading } from '@/constants/workspace-theme'
import type { TaraAgeBand } from '@/lib/tara-api'

export function AgeGateModal({ visible, onVerified, onClose }: {
  visible: boolean
  onVerified: (birthDate: string, ageBand: TaraAgeBand) => void
  onClose: () => void
}) {
  const [date, setDate] = useState('')
  const [error, setError] = useState('')

  const proceed = () => {
    const parts = date.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
    const iso = parts ? `${parts[3]}-${parts[2]}-${parts[1]}` : ''
    const birth = new Date(`${iso}T12:00:00Z`)
    const now = new Date()
    if (!Number.isFinite(birth.getTime()) || birth.toISOString().slice(0, 10) !== iso || birth > now) {
      setError('Enter your date of birth in DD/MM/YYYY format.')
      return
    }
    const beforeBirthday = now.getUTCMonth() < birth.getUTCMonth() ||
      (now.getUTCMonth() === birth.getUTCMonth() && now.getUTCDate() < birth.getUTCDate())
    const age = now.getUTCFullYear() - birth.getUTCFullYear() - Number(beforeBirthday)
    if (age < 13 || age > 120) {
      setError('Enter a valid date of birth. Sage Mode accounts are available from age 13.')
      return
    }
    setError('')
    setDate('')
    onVerified(iso, age < 16 ? '13-15' : age < 18 ? '16-17' : 'adult')
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>Date of birth</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Cancel" style={styles.close} onPress={onClose}>
              <Ionicons name="close" size={23} color={colors.primary} />
            </Pressable>
          </View>
          <Text style={styles.body}>We use your date of birth to apply the right settings for your age. Tara chat is available from age 16.</Text>
          <TextInput accessibilityLabel="Date of birth" placeholder="DD/MM/YYYY" placeholderTextColor={colors.inkSoft}
            value={date} onChangeText={setDate} maxLength={10} style={styles.field} />
          {!!error && <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
          <Pressable accessibilityRole="button" style={styles.button} onPress={proceed}>
            <Text style={styles.buttonText}>Continue</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, padding: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(23,17,14,0.72)' },
  card: { width: '100%', maxWidth: 420, gap: 13, backgroundColor: colors.canvas, padding: 18, borderRadius: 23, borderColor: colors.border, borderWidth: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...workspaceHeading, fontSize: 29, lineHeight: 35 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  body: { fontSize: 14, lineHeight: 20, color: colors.inkSoft },
  field: { minHeight: 48, borderRadius: 12, padding: 12, borderColor: colors.border, borderWidth: 1, backgroundColor: colors.surface, fontSize: 15, color: colors.ink },
  error: { color: colors.danger, fontSize: 13, lineHeight: 19 },
  button: { minHeight: 48, backgroundColor: colors.action, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: colors.onAction, fontWeight: '700', fontSize: 15 },
})

