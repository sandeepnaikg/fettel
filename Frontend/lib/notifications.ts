import Constants from 'expo-constants'
import { isRunningInExpoGo, requireOptionalNativeModule } from 'expo'
import { Platform } from 'react-native'

export const MISSION_ALARM_CHANNEL_ID = 'mission-alarms'

export interface MissionAlarmNotificationPayload {
  alarmId: string
  time: string
  mission: string
  linkedTaskTitle?: string
}

type NotificationsModule = typeof import('expo-notifications')

let notificationsModulePromise: Promise<NotificationsModule | null> | null = null
let isNotificationHandlerInstalled = false
let notificationSetupPromise: Promise<void> | null = null

async function getNotificationsModule() {
  if (Platform.OS === 'web' || isRunningInExpoGo() || Constants.executionEnvironment === 'storeClient') {
    return null
  }

  if (!notificationsModulePromise) {
    // The package entry point loads push-token code that requires ExpoApplication.
    if (!requireOptionalNativeModule('ExpoApplication')) return null
    notificationsModulePromise = import('expo-notifications').catch(() => null)
  }

  return notificationsModulePromise
}

export async function addNotificationResponseListener(
  handler: (route?: string) => void
) {
  const Notifications = await getNotificationsModule()

  if (!Notifications) {
    return () => {}
  }

  const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
    const route = response.notification.request.content.data?.route
    handler(typeof route === 'string' ? route : undefined)
  })

  return () => {
    subscription.remove()
  }
}

export async function installNotificationHandler() {
  const Notifications = await getNotificationsModule()

  if (!Notifications || isNotificationHandlerInstalled) {
    return
  }

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false
    })
  })

  isNotificationHandlerInstalled = true
}

export function parseAlarmTime(time: string) {
  const match = time.trim().match(/^(\d{1,2}):(\d{2})$/)
  if (!match) {
    return null
  }

  const hour = Number(match[1])
  const minute = Number(match[2])
  if (!Number.isInteger(hour) || !Number.isInteger(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return null
  }

  return { hour, minute }
}

export async function ensureNotificationSetupAsync() {
  const Notifications = await getNotificationsModule()

  if (!Notifications) {
    return
  }

  if (!notificationSetupPromise) {
    notificationSetupPromise = (async () => {
      await installNotificationHandler()

      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync(MISSION_ALARM_CHANNEL_ID, {
          name: 'Mission alarms',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 300, 180, 300],
          lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
          sound: 'default',
          bypassDnd: false
        })
      }
    })()
  }

  await notificationSetupPromise
}

export async function requestNotificationPermissionsAsync() {
  const Notifications = await getNotificationsModule()

  if (!Notifications) {
    return false
  }

  await ensureNotificationSetupAsync()

  const existing = await Notifications.getPermissionsAsync()
  if (existing.granted) {
    return true
  }

  const requested = await Notifications.requestPermissionsAsync({
    ios: {
      allowAlert: true,
      allowBadge: false,
      allowSound: true
    }
  })

  return requested.granted
}

export async function scheduleMissionAlarmNotificationAsync(payload: MissionAlarmNotificationPayload) {
  const Notifications = await getNotificationsModule()
  const parsedTime = parseAlarmTime(payload.time)

  if (!Notifications || !parsedTime) {
    return null
  }

  const granted = await requestNotificationPermissionsAsync()
  if (!granted) {
    return null
  }

  await ensureNotificationSetupAsync()

  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'Mission alarm',
      body: payload.linkedTaskTitle
        ? `${payload.mission}\nTask: ${payload.linkedTaskTitle}`
        : payload.mission,
      sound: 'default',
      data: {
        route: '/pomodoro',
        missionAlarmId: payload.alarmId
      }
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: parsedTime.hour,
      minute: parsedTime.minute,
      channelId: Platform.OS === 'android' ? MISSION_ALARM_CHANNEL_ID : undefined
    }
  })
}

export async function cancelNotificationAsync(identifier?: string | null) {
  if (!identifier) return
  const Notifications = await getNotificationsModule()

  if (!Notifications) {
    return
  }

  try {
    await Notifications.cancelScheduledNotificationAsync(identifier)
  } catch {
    // Ignore stale notification ids.
  }
}

export async function scheduleNotification(options: {
  title: string
  body: string
  seconds: number
}) {
  const Notifications = await getNotificationsModule()
  if (!Notifications) return null

  const granted = await requestNotificationPermissionsAsync()
  if (!granted) return null

  await ensureNotificationSetupAsync()

  return Notifications.scheduleNotificationAsync({
    content: {
      title: options.title,
      body: options.body,
      sound: 'default'
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: options.seconds
    }
  })
}
