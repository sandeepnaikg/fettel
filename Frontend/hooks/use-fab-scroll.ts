import { useRef, useState, useCallback } from 'react'
import type { NativeSyntheticEvent, NativeScrollEvent } from 'react-native'

export function useFabScroll(threshold = 30) {
	const [isFabVisible, setIsFabVisible] = useState(true)
	const lastScrollY = useRef(0)

	const onScroll = useCallback(
		(event: NativeSyntheticEvent<NativeScrollEvent>) => {
			const currentY = event.nativeEvent.contentOffset.y
			const diff = currentY - lastScrollY.current

			// User scrolled down past threshold -> hide FAB
			if (diff > 6 && currentY > threshold) {
				setIsFabVisible(false)
			} else if (diff < -6 || currentY <= threshold) {
				// User scrolled up or returned to top -> show FAB
				setIsFabVisible(true)
			}
			lastScrollY.current = currentY
		},
		[threshold]
	)

	return {
		isFabVisible,
		setIsFabVisible,
		onScroll
	}
}

