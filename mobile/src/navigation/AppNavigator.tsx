import { ActivityIndicator, Platform, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import type { IconName } from '@/components/ui';
import { useSession } from '@/lib/session';
import BinsListScreen from '@/screens/BinsListScreen';
import CollectionDaysScreen from '@/screens/CollectionDaysScreen';
import ForgotPasswordScreen from '@/screens/ForgotPasswordScreen';
import HomeMapScreen from '@/screens/HomeMapScreen';
import LoginScreen from '@/screens/LoginScreen';
import MyReportsScreen from '@/screens/MyReportsScreen';
import NotificationsScreen from '@/screens/NotificationsScreen';
import OnboardingScreen from '@/screens/OnboardingScreen';
import ProfileScreen from '@/screens/ProfileScreen';
import ReportScreen from '@/screens/ReportScreen';
import { colors } from '@/theme';
import type { StackParams, TabParams } from '@/types';

const Stack = createNativeStackNavigator<StackParams>();
const Tabs = createBottomTabNavigator<TabParams>();

const TAB_ICONS: Record<keyof TabParams, [outline: IconName, filled: IconName]> = {
  Accueil: ['map-outline', 'map'],
  Bacs: ['trash-outline', 'trash'],
  Signaler: ['add-circle-outline', 'add-circle'],
  Suivi: ['document-text-outline', 'document-text'],
  Profil: ['person-outline', 'person'],
};

const theme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, primary: colors.primary, background: colors.background, card: colors.surface, text: colors.text, border: colors.border },
};

function MainTabs() {
  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color, size }) => <Ionicons name={TAB_ICONS[route.name][focused ? 1 : 0]} size={size} color={color} />,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.placeholder,
        tabBarStyle: Platform.OS === 'web' ? { height: 62 } : undefined,
      })}
    >
      <Tabs.Screen name="Accueil" component={HomeMapScreen} />
      <Tabs.Screen name="Bacs" component={BinsListScreen} />
      <Tabs.Screen name="Signaler" component={ReportScreen} />
      <Tabs.Screen name="Suivi" component={MyReportsScreen} />
      <Tabs.Screen name="Profil" component={ProfileScreen} />
    </Tabs.Navigator>
  );
}

/** Les ecrans declares dependent de la session : connexion et deconnexion changent d'ecran d'elles-memes. */
export default function AppNavigator() {
  const { ready, user, onboarded } = useSession();
  if (!ready) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }
  return (
    <NavigationContainer theme={theme} documentTitle={{ formatter: () => 'EcoSousse' }}>
      <Stack.Navigator screenOptions={{ headerShown: false, headerBackButtonDisplayMode: 'minimal' }}>
        {user ? (
          <>
            <Stack.Screen name="Main" component={MainTabs} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ headerShown: true }} />
            <Stack.Screen name="Jours" component={CollectionDaysScreen} options={{ headerShown: true, title: 'Jours de passage' }} />
          </>
        ) : onboarded ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="MotDePasseOublie" component={ForgotPasswordScreen} options={{ headerShown: true, title: 'Mot de passe oublié' }} />
          </>
        ) : (
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
