# Halalist Mobile - Code Patterns & Architecture

## Overview
This document describes the architectural patterns, coding conventions, and best practices used throughout the Halalist mobile app.

## Architecture Principles

### 1. Expo Router File-Based Routing
- Routes are defined by file structure in `app/` directory
- Folders with parentheses like `(auth)` create route groups (not path segments)
- Layouts (`_layout.tsx`) wrap their children and provide navigation context
- Dynamic routes use `[param]` syntax (not yet implemented, for future phases)

**Example Structure:**
```
app/
  (auth)/        → /auth routes (grouping, no prefix)
    _layout.tsx  → Stack navigator
    login.tsx    → /auth/login route
  (tabs)/        → /tabs routes (grouping)
    _layout.tsx  → Bottom tab navigator
    index.tsx    → /tabs/ (home tab)
```

### 2. Context-Based Global State
- `AuthContext.tsx` provides global auth state
- Wraps entire app at root layout
- Uses React Context API for simplicity (no Redux needed at this phase)
- Persists tokens to SecureStore on each update

**Pattern:**
```tsx
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
```

### 3. Service Layer Architecture
- **API Service** (`services/api.ts`): Low-level HTTP client
  - Axios instance with JWT interceptors
  - Token refresh logic
  - Helper methods for common operations

- **Auth Service** (`services/auth.ts`): High-level business logic
  - Pure functions (no state side effects)
  - Handles token storage
  - Calls API service, returns typed responses

**Pattern:**
```tsx
// Low level
export const apiPost = async <T>(url: string, data?: any): Promise<T> => {
  const instance = getApi();
  return instance.post<T>(url, data).then(r => r.data);
};

// High level
export const loginUser = async (data: LoginRequest): Promise<AuthResponse> => {
  const response = await apiPost<AuthResponse>('auth/login/', data);
  if (response.access && response.refresh) {
    await saveAuthTokens({...});
  }
  return response;
};

// Context calls auth service
const login = async (credentials: LoginRequest) => {
  await loginUser(credentials);  // ← Auth service
  const profile = await getProfile();
  setUser(profile);
};
```

### 4. Component Composition
- Small, focused, reusable components
- Props are fully typed with interfaces
- StyleSheet.create for all styling
- Use React.forwardRef for component refs when needed

**Pattern:**
```tsx
interface ButtonProps extends TouchableOpacityProps {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  children: React.ReactNode;
}

const Button = React.forwardRef<any, ButtonProps>(
  ({ variant = 'primary', size = 'md', ...props }, ref) => {
    // Implementation
  }
);
```

### 5. Type Safety
- TypeScript strict mode enabled
- All services export typed interfaces
- API responses fully typed
- Components have strongly typed props

**Key Interfaces:**
```tsx
// services/api.ts
export interface User {
  id: string;
  email: string;
  username: string;
  avatar?: string;
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

// services/auth.ts
export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  access: string;
  refresh: string;
  user?: User;
}
```

## Code Patterns

### Authentication Flow

**1. Auto-Login on App Start**
```tsx
// AuthContext initialization
useEffect(() => {
  const initialize = async () => {
    initApi(); // Set up interceptors
    const accessToken = await SecureStore.getItemAsync('access_token');

    if (accessToken) {
      try {
        const profile = await getProfile();
        setUser(profile); // User authenticated
      } catch {
        // Token invalid, logout
        await clearAuthTokens();
      }
    }
    setIsLoading(false);
  };
  initialize();
}, []);
```

**2. Manual Login**
```tsx
const handleLogin = async () => {
  if (!validateForm()) return;

  try {
    setIsLoading(true);
    await login(credentials); // ← AuthContext method
    router.replace('/(tabs)'); // Navigate after success
  } catch (error) {
    Alert.alert('Login Failed', error.message);
  } finally {
    setIsLoading(false);
  }
};
```

**3. Automatic Token Refresh**
```tsx
// In api.ts interceptor
api.interceptors.response.use(
  response => response,
  async (error) => {
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      const refreshToken = await SecureStore.getItemAsync('refresh_token');
      const { access } = await axios.post('auth/token/refresh/', { refresh });
      await SecureStore.setItemAsync('access_token', access);

      originalRequest.headers.Authorization = `Bearer ${access}`;
      return api(originalRequest); // Retry original request
    }
    return Promise.reject(error);
  }
);
```

### Form Handling

**1. Form State & Validation**
```tsx
const [email, setEmail] = useState('');
const [errors, setErrors] = useState<{ email?: string }>({});

const validateForm = (): boolean => {
  const newErrors: typeof errors = {};

  if (!email.trim()) {
    newErrors.email = 'Email is required';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    newErrors.email = 'Invalid email format';
  }

  setErrors(newErrors);
  return Object.keys(newErrors).length === 0;
};
```

**2. Error State & UI Updates**
```tsx
<Input
  label="Email"
  placeholder="you@example.com"
  value={email}
  onChangeText={(text) => {
    setEmail(text);
    // Clear error on user input
    if (errors.email) {
      setErrors({ ...errors, email: undefined });
    }
  }}
  error={errors.email}
/>
```

### Navigation Patterns

**1. Conditional Navigation Based on Auth**
```tsx
// Root index.tsx
export default function Index() {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading) {
      router.replace(isAuthenticated ? '/(tabs)' : '/(auth)/welcome');
    }
  }, [isAuthenticated, isLoading]);

  return null; // Render nothing while redirecting
}
```

**2. Stack Navigation with No Headers**
```tsx
// Auth layout with Stack
<Stack screenOptions={{ headerShown: false }}>
  <Stack.Screen name="welcome" />
  <Stack.Screen name="login" />
</Stack>
```

**3. Tab Navigation with Custom Styling**
```tsx
// Tab layout with custom colors
<Tabs
  screenOptions={{
    headerShown: false,
    tabBarActiveTintColor: Colors.primary,
    tabBarInactiveTintColor: Colors.textLight,
    tabBarStyle: {
      backgroundColor: Colors.surface,
      borderTopColor: Colors.border,
    },
  }}
>
  <Tabs.Screen name="index" options={{ title: 'Home' }} />
</Tabs>
```

### Styling Patterns

**1. Centralized Design Tokens**
```tsx
// constants/theme.ts
export const Colors = {
  primary: '#E8913A',
  secondary: '#2D1B3D',
  // ... etc
};

export const Fonts = {
  outfit: {
    bold: 'Outfit_700Bold',
    // ...
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};
```

**2. Reusable StyleSheet**
```tsx
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.lg,
  },
  title: {
    fontSize: 28,
    fontFamily: Fonts.outfit.bold,
    color: Colors.text,
    marginBottom: Spacing.md,
  },
});
```

**3. Variant-Based Styling**
```tsx
// Button component
const containerStyle = {
  ...styles.container,
  ...styles[`variant_${variant}`],
  ...styles[`size_${size}`],
};

// Variants defined as:
variant_primary: {
  backgroundColor: Colors.primary,
},
variant_secondary: {
  backgroundColor: Colors.background,
  borderWidth: 2,
  borderColor: Colors.secondary,
},
```

### Error Handling

**1. API Error Handling**
```tsx
export const loginUser = async (data: LoginRequest) => {
  try {
    const response = await apiPost<AuthResponse>('auth/login/', data);
    await saveAuthTokens(response);
    return response;
  } catch (error) {
    console.error('Login error:', error);
    throw error; // Propagate to caller
  }
};
```

**2. Context Error State**
```tsx
const [error, setError] = useState<string | null>(null);

const login = async (credentials: LoginRequest) => {
  setError(null);
  try {
    // ... login logic
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Login failed';
    setError(message);
    throw err;
  }
};

// Clear errors
const clearError = () => setError(null);
```

**3. UI Error Display**
```tsx
<Input
  value={email}
  error={errors.email}
/>

{/* Error message automatically shown by Input component */}

// Or manual errors
{error && (
  <Alert
    title="Error"
    message={error}
    onDismiss={() => clearError()}
  />
)}
```

## Best Practices

### 1. Loading States
- Always show loading indicator during async operations
- Disable interactive elements during loading
- Use ActivityIndicator for button loading

```tsx
<Button
  loading={isLoading}
  disabled={isLoading}
  onPress={handleLogin}
>
  Sign In
</Button>
```

### 2. Secure Storage
- Use `expo-secure-store` for tokens
- Never store in AsyncStorage or state
- Clear on logout

```tsx
await SecureStore.setItemAsync('access_token', token);
await SecureStore.deleteItemAsync('access_token');
```

### 3. Type Exports
- Export all types from service modules
- Use interfaces not types for extensibility
- Keep types close to where they're used

```tsx
// services/auth.ts
export interface LoginRequest { /* ... */ }
export interface LoginResponse { /* ... */ }

// In component
import type { LoginRequest } from 'services/auth';
```

### 4. Reusable Hooks (Future)
Can be added later, e.g.:
```tsx
// hooks/useForm.ts
export const useForm = (initialValues, onSubmit) => {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  // ... validation logic
  return { values, errors, handleChange, handleSubmit };
};
```

## Common Gotchas

### 1. useAuth Outside AuthProvider
```tsx
// ❌ Will throw error
<MyComponent /> // If outside <AuthProvider>

// ✅ Always inside provider
<AuthProvider>
  <MyComponent /> // Safe to use useAuth
</AuthProvider>
```

### 2. Navigation Before Loading Complete
```tsx
// ❌ Navigation might fail if routes not ready
router.replace('/(tabs)');

// ✅ Wait for loading to finish
if (!isLoading) {
  router.replace(isAuthenticated ? '/(tabs)' : '/(auth)/welcome');
}
```

### 3. Stale Closure in Async Handlers
```tsx
// ❌ error variable might be stale
const error = errors.email;
setTimeout(() => Alert.alert(error), 1000);

// ✅ Capture in function closure
const handleAlert = () => Alert.alert(errors.email);
```

## Testing Considerations

- Mock API responses in tests
- Mock SecureStore for auth tests
- Test error states and edge cases
- Use fixtures for consistent test data

```tsx
// Mock SecureStore for tests
jest.mock('expo-secure-store', () => ({
  setItemAsync: jest.fn(),
  getItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));
```

## Future Enhancements

1. **Custom Hooks**: Extract form logic into reusable hooks
2. **Error Boundaries**: Add error boundaries for crash recovery
3. **Offline Support**: Add AsyncStorage for caching
4. **Analytics**: Integrate analytics service
5. **Push Notifications**: Add expo-notifications
6. **Testing**: Jest + React Native Testing Library
