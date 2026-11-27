import React, { useState } from 'react'
import { Modal, View, Text, StyleSheet, Pressable, TextInput, Alert } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { brand, shadows } from '@/constants/brand'

interface AgeGateModalProps {
	visible: boolean
	onVerified: (isAdult: boolean, parentEmail?: string) => void
}

export function AgeGateModal({ visible, onVerified }: AgeGateModalProps) {
	const [selectedAge, setSelectedAge] = useState<'adult' | 'minor' | 'under13' | null>(null)
	const [parentEmail, setParentEmail] = useState('')

	const handleProceed = () => {
		if (!selectedAge) {
			Alert.alert('Age Selection Required', 'Please select your age bracket to continue safely.')
			return
		}

		if (selectedAge === 'under13') {
			Alert.alert(
				'Age Requirement',
				'Under current child data protection laws (COPPA / India DPDP Act), Sage Mode is designed for students aged 13 and above. Please have a parent or guardian supervise your study schedule.'
			)
			return
		}

		if (selectedAge === 'minor') {
			if (!parentEmail.trim() || !parentEmail.includes('@')) {
				Alert.alert(
					'Guardian Email Required',
					'Under digital personal data protection laws, students under 18 must provide a parent or guardian email for digital study supervision.'
				)
				return
			}
			onVerified(false, parentEmail.trim())
			return
		}

		onVerified(true)
	}

	return (
		<Modal visible={visible} transparent animationType="fade">
			<View style={styles.backdrop}>
				<View style={styles.card}>
					<View style={styles.iconCircle}>
						<Ionicons name="shield-half-outline" size={28} color={brand.colors.primary} />
					</View>

					<Text style={styles.title}>Safety & Age Verification</Text>
					<Text style={styles.subtitle}>
						To comply with digital student data protection laws (India DPDP Act & COPPA), please confirm your age.
					</Text>

					<View style={styles.optionsList}>
						<Pressable
							style={[styles.optionItem, selectedAge === 'adult' && styles.optionItemActive]}
							onPress={() => setSelectedAge('adult')}
						>
							<Ionicons
								name={selectedAge === 'adult' ? 'radio-button-on' : 'radio-button-off'}
								size={18}
								color={selectedAge === 'adult' ? brand.colors.primary : brand.colors.inkSoft}
							/>
							<View style={styles.optionCopy}>
								<Text style={[styles.optionTitle, selectedAge === 'adult' && styles.optionTitleActive]}>
									I am 18 years or older
								</Text>
								<Text style={styles.optionDesc}>Independent scholar / Adult study mode</Text>
							</View>
						</Pressable>

						<Pressable
							style={[styles.optionItem, selectedAge === 'minor' && styles.optionItemActive]}
							onPress={() => setSelectedAge('minor')}
						>
							<Ionicons
								name={selectedAge === 'minor' ? 'radio-button-on' : 'radio-button-off'}
								size={18}
								color={selectedAge === 'minor' ? brand.colors.primary : brand.colors.inkSoft}
							/>
							<View style={styles.optionCopy}>
								<Text style={[styles.optionTitle, selectedAge === 'minor' && styles.optionTitleActive]}>
									I am 13 – 17 years old
								</Text>
								<Text style={styles.optionDesc}>High school / Competitive prep with guardian consent</Text>
							</View>
						</Pressable>

						<Pressable
							style={[styles.optionItem, selectedAge === 'under13' && styles.optionItemActive]}
							onPress={() => setSelectedAge('under13')}
						>
							<Ionicons
								name={selectedAge === 'under13' ? 'radio-button-on' : 'radio-button-off'}
								size={18}
								color={selectedAge === 'under13' ? brand.colors.primary : brand.colors.inkSoft}
							/>
							<View style={styles.optionCopy}>
								<Text style={[styles.optionTitle, selectedAge === 'under13' && styles.optionTitleActive]}>
									I am under 13 years old
								</Text>
								<Text style={styles.optionDesc}>Requires parent supervision</Text>
							</View>
						</Pressable>
					</View>

					{selectedAge === 'minor' && (
						<View style={styles.minorNoticeBox}>
							<Text style={styles.minorNoticeTitle}>Parent / Guardian Email</Text>
							<TextInput
								style={styles.textInput}
								placeholder="guardian@example.com"
								placeholderTextColor={brand.colors.inkSoft}
								value={parentEmail}
								onChangeText={setParentEmail}
								keyboardType="email-address"
								autoCapitalize="none"
							/>
							<Text style={styles.minorNoticeFoot}>
								We will send a read-only progress confirmation link to your guardian.
							</Text>
						</View>
					)}

					<Pressable style={styles.confirmBtn} onPress={handleProceed}>
						<Text style={styles.confirmBtnText}>Confirm & Continue</Text>
					</Pressable>
				</View>
			</View>
		</Modal>
	)
}

const styles = StyleSheet.create({
	backdrop: {
		flex: 1,
		backgroundColor: 'rgba(0,0,0,0.7)',
		alignItems: 'center',
		justifyContent: 'center',
		padding: 20
	},
	card: {
		width: '100%',
		backgroundColor: brand.colors.surface,
		borderRadius: 28,
		padding: 22,
		...shadows.card
	},
	iconCircle: {
		width: 48,
		height: 48,
		borderRadius: 24,
		backgroundColor: brand.colors.surfaceSoft,
		alignItems: 'center',
		justifyContent: 'center',
		marginBottom: 12
	},
	title: {
		fontSize: 20,
		fontWeight: '900',
		color: brand.colors.ink,
		marginBottom: 4
	},
	subtitle: {
		fontSize: 13,
		lineHeight: 18,
		color: brand.colors.inkSoft,
		marginBottom: 16
	},
	optionsList: {
		gap: 8,
		marginBottom: 16
	},
	optionItem: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		padding: 14,
		borderRadius: 16,
		backgroundColor: brand.colors.canvas,
		borderWidth: 1,
		borderColor: brand.colors.border
	},
	optionItemActive: {
		backgroundColor: brand.colors.surfaceSoft,
		borderColor: brand.colors.primary
	},
	optionCopy: {
		flex: 1
	},
	optionTitle: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink,
		marginBottom: 2
	},
	optionTitleActive: {
		color: brand.colors.ink
	},
	optionDesc: {
		fontSize: 12,
		color: brand.colors.inkSoft
	},
	minorNoticeBox: {
		backgroundColor: 'rgba(244, 162, 97, 0.1)',
		borderRadius: 16,
		borderWidth: 1,
		borderColor: 'rgba(244, 162, 97, 0.3)',
		padding: 14,
		marginBottom: 16
	},
	minorNoticeTitle: {
		fontSize: 12,
		fontWeight: '800',
		color: '#d35400',
		marginBottom: 8
	},
	textInput: {
		backgroundColor: brand.colors.surface,
		borderWidth: 1,
		borderColor: brand.colors.border,
		borderRadius: 12,
		paddingHorizontal: 12,
		paddingVertical: 10,
		fontSize: 14,
		color: brand.colors.ink,
		marginBottom: 6
	},
	minorNoticeFoot: {
		fontSize: 11,
		color: brand.colors.inkSoft,
		lineHeight: 15
	},
	confirmBtn: {
		backgroundColor: brand.colors.primary,
		paddingVertical: 14,
		borderRadius: 16,
		alignItems: 'center'
	},
	confirmBtnText: {
		fontSize: 14,
		fontWeight: '800',
		color: brand.colors.ink
	}
})

