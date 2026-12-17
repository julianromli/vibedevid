"use client";

import { useTranslation } from "react-i18next";
import { AuthCard } from "@/components/auth/auth-card";
import { EmailStep } from "@/components/auth/email-step";
import { OtpStep } from "@/components/auth/otp-step";
import { StepTransition } from "@/components/auth/step-transition";
import { useEmailOtpFlow } from "@/hooks/use-email-otp-flow";

export default function AuthPage({
  step,
  redirectTo,
}: {
  step?: "code";
  redirectTo?: string;
}) {
  const { t } = useTranslation("auth");
  const flow = useEmailOtpFlow({ step, redirectTo });
  const onCodeStep = flow.step === "code" && flow.pendingEmail !== null;

  return (
    <AuthCard
      backLabel={t("code.changeEmail")}
      onBack={onCodeStep ? flow.backToEmail : undefined}
    >
      <StepTransition stepKey={onCodeStep ? "code" : "email"}>
        {onCodeStep ? (
          <OtpStep
            code={flow.code}
            email={flow.pendingEmail ?? ""}
            key="code"
            message={flow.codeMessage}
            onChange={flow.changeCode}
            onResend={flow.resend}
            onVerify={flow.verify}
            resending={flow.resending}
            secondsLeft={flow.secondsLeft}
            sendLimited={flow.sendLimited}
            status={flow.codeStatus}
          />
        ) : (
          <EmailStep
            email={flow.email}
            error={flow.emailError}
            key="email"
            onChange={flow.changeEmail}
            onSubmit={flow.submitEmail}
            sending={flow.sending}
          />
        )}
      </StepTransition>
    </AuthCard>
  );
}
