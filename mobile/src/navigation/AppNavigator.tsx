import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import OnboardingScreen from '../screens/OnboardingScreen';
import LoginScreen from '../screens/LoginScreen';
import HomeMapScreen from '../screens/HomeMapScreen';
import BinsListScreen from '../screens/BinsListScreen';
import ReportScreen from '../screens/ReportScreen';
import MyReportsScreen from '../screens/MyReportsScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import CollectionDaysScreen from '../screens/CollectionDaysScreen';
import ProfileScreen from '../screens/ProfileScreen';

const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();

const TAB_ICONS: Record<string, { outline: any; filled: any }> = {
  Accueil: { outline: 'home-outline', filled: 'home' },
  Bacs: { outline: 'trash-outline', filled: 'trash' },
  Signaler: { outline: 'add-circle-outline', filled: 'add-circle' },
  'Mes signalements': { outline: 'document-text-outline', filled: 'document-text' },
  Profil: { outline: 'person-outline', filled: 'person' },
};

function MainTabs() {
  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color, size }) => {
          const icons = TAB_ICONS[route.name];
          const name = focused ? icons.filled : icons.outline;
          return <Ionicons name={name} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#16A34A',
        tabBarInactiveTintColor: '#64748B',
        tabBarStyle: { backgroundColor: '#FFFFFF', borderTopColor: '#E2E8F0' },
      })}
    >
      <Tabs.Screen name="Accueil" component={HomeMapScreen} />
      <Tabs.Screen name="Bacs" component={BinsListScreen} />
      <Tabs.Screen name="Signaler" component={ReportScreen} />
      <Tabs.Screen name="Mes signalements" component={MyReportsScreen} />
      <Tabs.Screen name="Profil" component={ProfileScreen} />
    </Tabs.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Main" component={MainTabs} />
          <Stack.Screen name="Notifications" component={NotificationsScreen} />
          <Stack.Screen name="Jours" component={CollectionDaysScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}