import React from 'react'
import { Subject } from 'rxjs'

// Create a subject for onboarding dialog events
export const onboardingDialogSubject = new Subject()

const OnboardingDialog = () => {
  return null // This component doesn't render anything, just provides the subject
}

export default OnboardingDialog
