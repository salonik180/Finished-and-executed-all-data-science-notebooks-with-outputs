import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { AuthProvider, useAuth } from './context/AuthContext';

// Auth screens
import Login from './aoth/Login';
import Register from './aoth/Register';

// App screens
import AITools from './screens/AITools';
import Automations from './screens/Automations';
import Dashboard from './screens/Dashboard';
import Index from './screens/Index';
import Settings from './screens/Settings';

const Stack = createStackNavigator();

function RootNavigator() {
  const { user } = useAuth(); // null if not logged in

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          // AppStack
          <>
            <Stack.Screen name="Index" component={Index} />
            <Stack.Screen name="Dashboard" component={Dashboard} />
            <Stack.Screen name="AITools" component={AITools} />
            <Stack.Screen name="Automations" component={Automations} />
            <Stack.Screen name="Settings" component={Settings} />
          </>
        ) : (
          // AuthStack
          <>
            <Stack.Screen name="Login" component={Login} />
            <Stack.Screen name="Register" component={Register} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}
