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
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { resetPassword } from '../../src/api/auth';
import { FloatingInput } from '../../src/components/ui/FloatingInput';
import { GradientButton } from '../../src/components/ui/GradientButton';

const schema = z.object({
  newPassword: z.string().min(8, 'Password must be at least 8 characters'),
});

type FormData = z.infer<typeof schema>;

export default function ResetPasswordScreen() {
  const router = useRouter();
  const { token } = useLocalSearchParams<{ token?: string }>();
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    if (!token) {
      setErrorMsg('No reset token found. Please use the link in your email.');
      return;
    }
    try {
      setErrorMsg('');
      await resetPassword(token, data.newPassword);
      setSubmitted(true);
    } catch (e: any) {
      setErrorMsg(e?.response?.data?.message || 'Failed to reset password. Token may be expired.');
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
                <Text style={styles.successTitle}>Password Reset!</Text>
                <Text style={styles.successBody}>
                  Your password has been successfully reset. You can now log in with your new credentials.
                </Text>
                <GradientButton
                  title="Back to Sign In"
                  onPress={() => router.replace('/(auth)/login')}
                  style={styles.backToLoginButton}
                />
              </View>
            ) : (
              /* Form state */
              <>
                <View style={styles.iconContainer}>
                  <Feather name="lock" size={32} color="#8b5cf6" />
                </View>
                <Text style={styles.title}>Reset password</Text>
                <Text style={styles.subtitle}>
                  Enter the new password you wish to use for your account.
                </Text>

                {errorMsg ? (
                  <Text style={styles.errorText}>{errorMsg}</Text>
                ) : null}

                <View style={styles.form}>
                  <Controller
                    control={control}
                    name="newPassword"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <FloatingInput
                        label="New Password"
                        onBlur={onBlur}
                        onChangeText={onChange}
                        value={value}
                        secureTextEntry
                        autoCapitalize="none"
                        error={errors.newPassword?.message}
                      />
                    )}
                  />

                  <GradientButton
                    title={isSubmitting ? 'Resetting...' : 'Reset Password'}
                    onPress={handleSubmit(onSubmit)}
                    loading={isSubmitting}
                    style={styles.submitButton}
                  />

                  <TouchableOpacity
                    onPress={() => router.replace('/(auth)/login')}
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
  container: { flex: 1, backgroundColor: '#0f0c29' },
  flex: { flex: 1 },
  header: { paddingTop: 56, paddingHorizontal: 24, paddingBottom: 16, position: 'relative', overflow: 'hidden' },
  orb: { position: 'absolute', borderRadius: 999 },
  orb1: { width: 200, height: 200, top: -80, right: -60, backgroundColor: 'rgba(99,102,241,0.2)' },
  backButton: { paddingVertical: 8, paddingHorizontal: 4 },
  backButtonText: { color: 'rgba(199,210,254,0.9)', fontSize: 15, fontWeight: '600', fontFamily: 'System' },
  scrollContent: { flexGrow: 1 },
  formContainer: { flex: 1, backgroundColor: '#f8fafc', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 28, paddingTop: 36, minHeight: 500 },
  iconContainer: { width: 72, height: 72, borderRadius: 20, backgroundColor: '#ede9fe', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  iconEmoji: { fontSize: 32 },
  title: { fontSize: 26, fontWeight: '800', color: '#1e293b', marginBottom: 8, letterSpacing: -0.5, fontFamily: 'System' },
  subtitle: { fontSize: 15, color: '#64748b', lineHeight: 22, marginBottom: 28, fontFamily: 'System' },
  errorText: { color: '#ef4444', marginBottom: 16, fontSize: 14, textAlign: 'center', fontWeight: '500' },
  form: { gap: 4 },
  submitButton: { marginTop: 20 },
  cancelButton: { alignItems: 'center', paddingVertical: 14 },
  cancelText: { color: '#6366f1', fontSize: 14, fontWeight: '600', fontFamily: 'System' },
  successContainer: { alignItems: 'center', paddingTop: 20 },
  successIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#d1fae5', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  successIconText: { fontSize: 36, color: '#10b981', fontWeight: '700' },
  successTitle: { fontSize: 24, fontWeight: '800', color: '#1e293b', marginBottom: 12, fontFamily: 'System' },
  successBody: { fontSize: 15, color: '#64748b', textAlign: 'center', lineHeight: 22, marginBottom: 28, fontFamily: 'System' },
  backToLoginButton: { width: '100%', marginBottom: 12 },
});
