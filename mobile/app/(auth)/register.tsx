import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useRouter } from 'expo-router';
import { useAuthStore } from '../../src/store/authStore';
import { Feather } from '@expo/vector-icons';
import { FloatingInput } from '../../src/components/ui/FloatingInput';
import { GradientButton } from '../../src/components/ui/GradientButton';
import { TradeCard } from '../../src/components/ui/TradeCard';

const registerSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  businessName: z.string().min(1, 'Business name is required'),
  email: z.string().email('Invalid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must contain an uppercase letter')
    .regex(/[0-9]/, 'Must contain a number'),
  tradeType: z.enum(['plumber', 'electrician', 'hvac', 'cleaner', 'landscaper', 'handyman', 'custom']),
});

type RegisterFormData = z.infer<typeof registerSchema>;

const TRADE_OPTIONS = [
  { value: 'plumber', label: 'Plumber', icon: 'tool' },
  { value: 'electrician', label: 'Electrician', icon: 'zap' },
  { value: 'hvac', label: 'HVAC', icon: 'thermometer' },
  { value: 'cleaner', label: 'Cleaner', icon: 'star' },
  { value: 'landscaper', label: 'Landscaper', icon: 'sun' },
  { value: 'handyman', label: 'Handyman', icon: 'trello' },
  { value: 'custom', label: 'Custom', icon: 'settings' },
] as const;

function PasswordStrengthBar({ password }: { password: string }) {
  if (!password) return null;

  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  const segments = score <= 1 ? 1 : score === 2 ? 2 : score === 3 ? 3 : 4;
  const label = score <= 1 ? 'Weak' : score === 2 ? 'Fair' : score === 3 ? 'Good' : 'Strong';
  const color = score <= 1 ? '#ef4444' : score === 2 ? '#f97316' : score === 3 ? '#eab308' : '#10b981';

  return (
    <View style={strengthStyles.container}>
      <View style={strengthStyles.bars}>
        {[1, 2, 3, 4].map((seg) => (
          <View
            key={seg}
            style={[
              strengthStyles.bar,
              { backgroundColor: seg <= segments ? color : '#e2e8f0' },
            ]}
          />
        ))}
      </View>
      <Text style={[strengthStyles.label, { color }]}>{label}</Text>
    </View>
  );
}

const strengthStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    marginBottom: 4,
  },
  bars: {
    flex: 1,
    flexDirection: 'row',
    gap: 4,
  },
  bar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    fontFamily: 'System',
    minWidth: 40,
  },
});

export default function RegisterScreen() {
  const router = useRouter();
  const { register: registerUser, isLoading } = useAuthStore();

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: { tradeType: 'plumber' },
  });

  const watchedPassword = watch('password', '');

  const onSubmit = async (data: RegisterFormData) => {
    try {
      await registerUser(data);
      router.replace('/(tabs)');
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Registration failed. Please try again.';
      Alert.alert('Registration Failed', message, [{ text: 'OK' }]);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={[styles.orb, styles.orb1]} />
            <View style={[styles.orb, styles.orb2]} />

            <View style={styles.logoContainer}>
              <View style={styles.logoIcon}>
                <Feather name="zap" size={20} color="#fff" />
              </View>
              <Text style={styles.logoText}>TradeFlow</Text>
            </View>

            <Text style={styles.headerTitle}>Create account</Text>
            <Text style={styles.headerSubtitle}>Set up your business in minutes</Text>
          </View>

          {/* Form */}
          <View style={styles.formContainer}>
            {/* Personal info */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>PERSONAL INFO</Text>

              <View style={styles.row}>
                <View style={styles.halfField}>
                  <Controller
                    control={control}
                    name="firstName"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <FloatingInput
                        label="First name"
                        onBlur={onBlur}
                        onChangeText={onChange}
                        value={value}
                        autoCapitalize="words"
                        autoComplete="given-name"
                        error={errors.firstName?.message}
                      />
                    )}
                  />
                </View>
                <View style={styles.halfField}>
                  <Controller
                    control={control}
                    name="lastName"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <FloatingInput
                        label="Last name"
                        onBlur={onBlur}
                        onChangeText={onChange}
                        value={value}
                        autoCapitalize="words"
                        autoComplete="family-name"
                        error={errors.lastName?.message}
                      />
                    )}
                  />
                </View>
              </View>

              <View style={styles.fieldSpacing} />

              <Controller
                control={control}
                name="email"
                render={({ field: { onChange, onBlur, value } }) => (
                  <FloatingInput
                    label="Email address"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                    autoCorrect={false}
                    error={errors.email?.message}
                  />
                )}
              />

              <View style={styles.fieldSpacing} />

              <Controller
                control={control}
                name="password"
                render={({ field: { onChange, onBlur, value } }) => (
                  <View>
                    <FloatingInput
                      label="Password"
                      onBlur={onBlur}
                      onChangeText={onChange}
                      value={value}
                      secureTextEntry
                      showPasswordToggle
                      autoComplete="new-password"
                      error={errors.password?.message}
                    />
                    <PasswordStrengthBar password={watchedPassword} />
                  </View>
                )}
              />
            </View>

            {/* Trade selection */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>YOUR TRADE</Text>
              <Controller
                control={control}
                name="tradeType"
                render={({ field: { onChange, value } }) => (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.tradeScroll}
                    accessibilityRole="radiogroup"
                    accessibilityLabel="Trade type selection"
                  >
                    {TRADE_OPTIONS.map((trade) => (
                      <TradeCard
                        key={trade.value}
                        value={trade.value}
                        label={trade.label}
                        icon={trade.icon}
                        selected={value === trade.value}
                        onSelect={onChange}
                      />
                    ))}
                  </ScrollView>
                )}
              />
              {errors.tradeType && (
                <Text style={styles.errorText}>{errors.tradeType.message}</Text>
              )}
            </View>

            {/* Business info */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>BUSINESS DETAILS</Text>
              <Controller
                control={control}
                name="businessName"
                render={({ field: { onChange, onBlur, value } }) => (
                  <FloatingInput
                    label="Business name"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                    autoCapitalize="words"
                    autoComplete="organization"
                    error={errors.businessName?.message}
                  />
                )}
              />
            </View>

            {/* Submit */}
            <GradientButton
              title={isSubmitting || isLoading ? 'Creating account...' : 'Create Account'}
              onPress={handleSubmit(onSubmit)}
              loading={isSubmitting || isLoading}
              style={styles.submitButton}
            />

            {/* Sign in link */}
            <View style={styles.footer}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <Link href="/(auth)/login" asChild>
                <TouchableOpacity>
                  <Text style={styles.footerLink}>Sign In</Text>
                </TouchableOpacity>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0c29',
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 32,
    paddingHorizontal: 28,
    overflow: 'hidden',
    position: 'relative',
  },
  orb: {
    position: 'absolute',
    borderRadius: 999,
  },
  orb1: {
    width: 180,
    height: 180,
    top: -50,
    left: -50,
    backgroundColor: 'rgba(99,102,241,0.25)',
  },
  orb2: {
    width: 120,
    height: 120,
    top: 10,
    right: -30,
    backgroundColor: 'rgba(139,92,246,0.2)',
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 24,
  },
  logoIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: '#6366f1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoIconText: {
    fontSize: 18,
  },
  logoText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: -0.5,
    fontFamily: 'System',
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 4,
    letterSpacing: -0.5,
    fontFamily: 'System',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(199,210,254,0.8)',
    fontFamily: 'System',
  },
  formContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 24,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94a3b8',
    letterSpacing: 1.2,
    marginBottom: 12,
    fontFamily: 'System',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfField: {
    flex: 1,
  },
  fieldSpacing: {
    height: 12,
  },
  tradeScroll: {
    paddingBottom: 4,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12,
    marginTop: 6,
    fontFamily: 'System',
  },
  submitButton: {
    marginTop: 8,
    marginBottom: 20,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    color: '#64748b',
    fontSize: 14,
    fontFamily: 'System',
  },
  footerLink: {
    color: '#6366f1',
    fontSize: 14,
    fontWeight: '700',
    fontFamily: 'System',
  },
});
