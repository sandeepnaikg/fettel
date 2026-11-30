import React, { useState, useEffect, useRef } from 'react'
import { Modal, View, Text, StyleSheet, Pressable, Alert } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { shadows } from '@/constants/brand'
import { lightColors, workspaceColors, type SharedColors } from '@/constants/workspace-theme'
import { useAppColors } from '@/components/workspace-appearance'
import { logEvent } from '@/lib/analytics'

interface EmergencyUnlockModalProps {
	visible: boolean
	recoveryCredits: number
	onClose: () => void
	onUnlockConfirmed: () => void
}

const REASONS = [
	'Work / academic emergency',
	'Two-factor authentication / OTP',
	'Family or medical urgent communication',
	'Momentary impulse (I need to rethink)'
]

export function EmergencyUnlockModal({
	visible,
	recoveryCredits,
	onClose,
	onUnlockConfirmed
}: EmergencyUnlockModalProps) {
	const colors = useAppColors()
	const styles = colors === workspaceColors ? workspaceStyles : lightStyles
	const [secondsLeft, setSecondsLeft] = useState(60)
	const [selectedReason, setSelectedReason] = useState<string | null>(null)
	const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

	useEffect(() => {
		if (visible) {
			setSecondsLeft(60)
			setSelectedReason(null)
			timerRef.current = setInterval(() => {
				setSecondsLeft((prev) => {
					if (prev <= 1) {
						if (timerRef.current) clearInterval(timerRef.current)
						return 0
					}
					return prev - 1
				})
			}, 1000)
		} else {
			if (timerRef.current) clearInterval(timerRef.current)
		}

		return () => {
			if (timerRef.current) clearInterval(timerRef.current)
		}
	}, [visible])

	const handleExecuteUnlock = () => {
		if (secondsLeft > 0) {
			Alert.alert('Cooling Down', `Please wait ${secondsLeft} more seconds to complete the emergency reflection.`)
			return
		}
		if (!selectedReason) {
			Alert.alert('Reason Required', 'Please select a reason for unlocking to maintain accountability.')
			return
		}

		logEvent('emergency_unlock_used', { reason: selectedReason })
		onUnlockConfirmed()
		onClose()
		Alert.alert(
			'Emergency Access Granted (5 Mins) ⚠️',
			'Your Focus Shield is temporarily suspended for 5 minutes. Nuclear Mode will automatically re-engage afterwards.'
		)
	}

	return (
		<Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
			<View style={styles.backdrop}>
				<View style={styles.card}>
					<View style={styles.topRow}>
						<View style={styles.iconCircle}>
							<Ionicons name="key-outline" size={24} color="#e67e22" />
						</View>
						<Pressable onPress={onClose} style={styles.closeBtn}>
							<Ionicons name="close" size={20} color={colors.inkSoft} />
						</Pressable>
					</View>

					<Text style={styles.title}>Emergency Shield Override</Text>
					<Text style={styles.subtitle}>
						To prevent impulsive browsing, breaking a focus lock requires a 60-second delay and spending 1 recovery credit.
					</Text>

					{/* Cost Badge */}
					<View style={styles.costBadge}>
						<Ionicons name="shield-checkmark" size={16} color={colors.primary} />
						<Text style={styles.costText}>
							Cost: 1 Recovery Credit ({recoveryCredits} available)
						</Text>
					</View>

					{/* Timer Countdown */}
					<View style={styles.timerBox}>
						<Text style={styles.timerDigits}>00:{String(secondsLeft).padStart(2, '0')}</Text>
						<Text style={styles.timerSub}>
							{secondsLeft > 0 ? 'MANDATORY COOLING-OFF PERIOD' : 'OVERRIDE UNLOCKED'}
						</Text>
					</View>

					{/* Reason Selector */}
					<Text style={styles.reasonLabel}>State your purpose for emergency access:</Text>
					<View style={styles.reasonsList}>
						{REASONS.map((r) => {
							const isSelected = selectedReason === r
							return (
								<Pressable
									key={r}
									style={[styles.reasonOption, isSelected && styles.reasonOptionSelected]}
									onPress={() => setSelectedReason(r)}
								>
									<Ionicons
										name={isSelected ? 'radio-button-on' : 'radio-button-off'}
										size={16}
										color={isSelected ? colors.primary : colors.inkSoft}
									/>
									<Text style={[styles.reasonText, isSelected && styles.reasonTextSelected]}>
										{r}
									</Text>
								</Pressable>
							)
						})}
					</View>

					{/* Unlock Action Button */}
					<Pressable
						style={[
							styles.confirmBtn,
							(secondsLeft > 0 || !selectedReason) && styles.confirmBtnDisabled
						]}
						onPress={handleExecuteUnlock}
						disabled={secondsLeft > 0 || !selectedReason}
					>
						<Ionicons name="lock-open-outline" size={18} color={colors.ink} />
						<Text style={styles.confirmBtnText}>
							{secondsLeft > 0 ? `Wait ${secondsLeft}s to Unlock` : 'Confirm Emergency Unlock'}
						</Text>
					</Pressable>

					<Pressable style={styles.cancelBtn} onPress={onClose}>
						<Text style={styles.cancelBtnText}>Keep Shield Active (Recommended)</Text>
					</Pressable>
				</View>
			</View>
		</Modal>
	)
}

const makeStyles = (colors: SharedColors) => StyleSheet.create({
	backdrop: {
		flex: 1,
		backgroundColor: 'rgba(0,0,0,0.65)',
		justifyContent: 'flex-end'
	},
	card: {
		backgroundColor: colors.surface,
		borderTopLeftRadius: 30,
		borderTopRightRadius: 30,
		padding: 24,
		...shadows.card
	},
	topRow: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 12
	},
	iconCircle: {
		width: 44,
		height: 44,
		borderRadius: 22,
		backgroundColor: 'rgba(230, 126, 34, 0.14)',
		alignItems: 'center',
		justifyContent: 'center'
	},
	closeBtn: {
		padding: 6
	},
	title: {
		fontSize: 20,
		fontWeight: '900',
		color: colors.ink,
		marginBottom: 4
	},
	subtitle: {
		fontSize: 13,
		lineHeight: 18,
		color: colors.inkSoft,
		marginBottom: 14
	},
	costBadge: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6,
		backgroundColor: colors.surfaceSoft,
		paddingHorizontal: 12,
		paddingVertical: 8,
		borderRadius: 12,
		marginBottom: 16
	},
	costText: {
		fontSize: 12,
		fontWeight: '800',
		color: colors.ink
	},
	timerBox: {
		backgroundColor: colors.canvas,
		borderRadius: 18,
		borderWidth: 1,
		borderColor: colors.border,
		alignItems: 'center',
		justifyContent: 'center',
		paddingVertical: 16,
		marginBottom: 16
	},
	timerDigits: {
		fontSize: 34,
		fontWeight: '900',
		fontFamily: 'monospace',
		color: colors.ink,
		letterSpacing: 2
	},
	timerSub: {
		fontSize: 11,
		fontWeight: '800',
		color: colors.inkSoft,
		marginTop: 4,
		letterSpacing: 0.8
	},
	reasonLabel: {
		fontSize: 13,
		fontWeight: '800',
		color: colors.ink,
		marginBottom: 8
	},
	reasonsList: {
		gap: 8,
		marginBottom: 20
	},
	reasonOption: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		paddingVertical: 10,
		paddingHorizontal: 14,
		borderRadius: 12,
		backgroundColor: colors.canvas,
		borderWidth: 1,
		borderColor: colors.border
	},
	reasonOptionSelected: {
		backgroundColor: colors.surfaceSoft,
		borderColor: colors.primary
	},
	reasonText: {
		fontSize: 13,
		color: colors.inkSoft,
		flex: 1
	},
	reasonTextSelected: {
		color: colors.ink,
		fontWeight: '700'
	},
	confirmBtn: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		backgroundColor: '#e67e22',
		paddingVertical: 15,
		borderRadius: 16,
		marginBottom: 10
	},
	confirmBtnDisabled: {
		opacity: 0.45
	},
	confirmBtnText: {
		fontSize: 14,
		fontWeight: '800',
		color: '#ffffff'
	},
	cancelBtn: {
		alignItems: 'center',
		paddingVertical: 10
	},
	cancelBtnText: {
		fontSize: 13,
		fontWeight: '700',
		color: colors.inkSoft
	}
})


const lightStyles = makeStyles(lightColors)
const workspaceStyles = makeStyles(workspaceColors)
