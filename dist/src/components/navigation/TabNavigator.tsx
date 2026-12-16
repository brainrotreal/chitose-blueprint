import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View } from '@/components/ui/view';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable'
import { PlayIcon, MenuIcon, BookOpenIcon, UserIcon, NotebookPenIcon, PhoneIcon } from 'lucide-react-native';
import HomeScreen from '../../screens/HomeScreen';
import ChatbotScreen from '../../screens/ChatbotScreen';
import ReadingPage from '../../screens/ReadingPage';
import ProfileScreen from '../../screens/ProfileScreen';
import WritingScreen from '../../screens/WritingTrainingScreen';
import ModuleSelectionScreen from '../../screens/ModuleSelectionScreen';
import SettingsScreen from '../../screens/SettingsScreen';
import CadenceLessonHub from '../../modules/Cadence/CadenceLessonHub';
import EloquenceLessonHub from '../../modules/Eloquence/EloquenceLessonHub';
import SocialObservationScreen from '../../modules/Social/SocialObservationScreen';
import { SakuProvider } from '../../ai/saku/SakuRuntime';

const Tab = createBottomTabNavigator();

/** Reached from another screen, so they have no icon in the bar. */
const OFF_BAR = ['Settings', 'Cadence', 'Eloquence', 'Social'];

function TabBar({ state, descriptors, navigation }) {

  return (
    <View
      className="flex-row h-16 pb-2 bg-background-100 border-t border-gray-600 shadow-md"
    >
      {state.routes.map((route, index) => {
        if (OFF_BAR.includes(route.name)) return null;
        const { options } = descriptors[route.key];
        const label = options.tabBarLabel ?? options.title ?? route.name;
        const isFocused = state.index === index;

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name, route.params);
          }
        };

        const onLongPress = () => navigation.emit({
          type: 'tabLongPress',
          target: route.key,
        });

        return (
            <Pressable
              key={route.key}
              onPress={onPress}
              onLongPress={onLongPress}
              accessibilityRole="tab"
              accessibilityLabel={String(label)}
              accessibilityState={{ selected: isFocused }}
              className="flex-1 items-center justify-center">
            <Icon
              size={'xl'}
              as={
              route.name === 'Home' ? PlayIcon :
              route.name === 'Modules' ? MenuIcon :
              route.name === 'Reading' ? BookOpenIcon :
              route.name === 'Profile' ? UserIcon :
              route.name === 'Writing' ? NotebookPenIcon :
              route.name === 'Chatbot' ? PhoneIcon :
              null
              }
            />
            </Pressable>
        );
      })}
    </View>
  );
}

export default function TabNavigator() {
  return (
    <SakuProvider>
      <Tab.Navigator id={null} tabBar={(props) => <TabBar {...props} />}>
        <Tab.Screen name="Home" component={HomeScreen} />
        <Tab.Screen name="Modules" component={ModuleSelectionScreen} />
        <Tab.Screen name="Reading" component={ReadingPage} />
        <Tab.Screen name="Profile" component={ProfileScreen} />
        <Tab.Screen name="Writing" component={WritingScreen} />
        <Tab.Screen name="Chatbot" component={ChatbotScreen} />
        <Tab.Screen name="Cadence" component={CadenceLessonHub} />
        <Tab.Screen name="Eloquence" component={EloquenceLessonHub} />
        <Tab.Screen name="Social" component={SocialObservationScreen} />
        <Tab.Screen name="Settings" component={SettingsScreen} />
      </Tab.Navigator>
    </SakuProvider>
  );
}
