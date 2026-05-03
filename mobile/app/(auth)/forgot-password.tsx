import { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { forgotPassword } from '../../src/api/auth';
import { FloatingInput } from '../../src/components/ui/FloatingInput';
import { GradientButton } from '../../src/components/ui/GradientButton';

const schema = z.object({
  email: z.string().email('Please enter a valid email address'),
});

type FormData = z.infer<typeof schema>;

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [submitted, setSubmitted] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState('');

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    try {
      await forgotPassword(data.email);
    } catch {
      // Always show success to prevent email enumeration
    } finally {
      setSubmittedEmail(data.email);
      setSubmitted(true);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <View style={[styles.orb, styles.orb1]} />
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
          accessibilityLabel="Go back"
        >
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.formContainer}>
            {submitted ? (
              /* Success state */
              <View style={styles.successContainer}>
                <View style={styles.successIcon}>
                  <Feather name="check" size={36} color="#10b981" />
                </View>
                <Text style={styles.successTitle}>Check your email</Text>
                <Text style={styles.successBody}>
                  We've sent a password reset link to{'\n'}
                  <Text style={styles.successEmail}>{submittedEmail}</Text>
                </Text>
                <Text style={styles.successHint}>
                  Didn't receive it? Check your spam folder.
                </Text>
                <GradientButton
                  title="Back to Sign In"
                  onPress={() => router.replace('/(auth)/login')}
                  style={styles.backToLoginButton}
                />
                <GradientButton
                  title="Try again"
                  onPress={() => setSubmitted(false)}
                  variant="ghost"
                />
              </View>
            ) : (
              /* Form state */
              <>
                <View style={styles.iconContainer}>
                  <Feather name="key" size={32} color="#8b5cf6" />
                </View>
                <Text style={styles.title}>Forgot password?</Text>
                <Text style={styles.subtitle}>
                  Enter your email and we'll send you a reset link.
                </Text>

                <View style={styles.form}>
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

                  <GradientButton
                    title={isSubmitting ? 'Sending...' : 'Send Reset Link'}
                    onPress={handleSubmit(onSubmit)}
                    loading={isSubmitting}
                    style={styles.submitButton}
                  />

                  <TouchableOpacity
                    onPress={() => router.back()}
                    style={styles.cancelButton}
                  >
                    <Text style={styles.cancelText}>← Back to Sign In</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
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
  header: {
    paddingTop: 56,
    paddingHorizontal: 24,
    paddingBottom: 16,
    position: 'relative',
    overflow: 'hidden',
  },
  orb: {
    position: 'absolute',
    borderRadius: 999,
  },
  orb1: {
    width: 200,
    height: 200,
    top: -80,
    right: -60,
    backgroundColor: 'rgba(99,102,241,0.2)',
  },
  backButton: {
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  backButtonText: {
    color: 'rgba(199,210,254,0.9)',
    fontSize: 15,
    fontWeight: '600',
    fontFamily: 'System',
  },
  scrollContent: {
    flexGrow: 1,
  },
  formContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 28,
    paddingTop: 36,
    minHeight: 500,
  },
  iconContainer: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: '#ede9fe',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  iconEmoji: {
    fontSize: 32,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 8,
    letterSpacing: -0.5,
    fontFamily: 'System',
  },
  subtitle: {
    fontSize: 15,
    color: '#64748b',
    lineHeight: 22,
    marginBottom: 28,
    fontFamily: 'System',
  },
  form: {
    gap: 4,
  },
  submitButton: {
    marginTop: 20,
  },
  cancelButton: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  cancelText: {
    color: '#6366f1',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'System',
  },
  // Success state
  successContainer: {
    alignItems: 'center',
    paddingTop: 20,
  },
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#d1fae5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  successIconText: {
    fontSize: 36,
    color: '#10b981',
    fontWeight: '700',
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 12,
    fontFamily: 'System',
  },
  successBody: {
    fontSize: 15,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 8,
    fontFamily: 'System',
  },
  successEmail: {
    fontWeight: '700',
    color: '#1e293b',
  },
  successHint: {
    fontSize: 13,
    color: '#94a3b8',
    textAlign: 'center',
    marginBottom: 28,
    fontFamily: 'System',
  },
  backToLoginButton: {
    width: '100%',
    marginBottom: 12,
  },
});
