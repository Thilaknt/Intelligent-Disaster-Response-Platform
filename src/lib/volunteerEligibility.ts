import {
  VolunteerProfileData,
  VolunteerSkill,
  VolunteerAvailability,
  VolunteerIncident,
} from '../types/volunteer';

export interface EligibilityResult {
  isEligible: boolean;
  reason: string;
  matchedSkills: string[];
}

/**
 * Pure Frontend Eligibility Engine Mock (Section 15)
 * Evaluates volunteer qualification and safety rules.
 */
export function isVolunteerEligible(
  profile: VolunteerProfileData,
  skills: VolunteerSkill[],
  availability: VolunteerAvailability,
  incident: VolunteerIncident
): EligibilityResult {
  // Rule 1: Volunteer Identity Verification
  if (profile.verificationStatus !== 'VERIFIED') {
    return {
      isEligible: false,
      reason: 'Volunteer identity verification is pending or incomplete.',
      matchedSkills: [],
    };
  }

  // Rule 2: Volunteer Availability Status
  if (availability !== 'AVAILABLE') {
    return {
      isEligible: false,
      reason: 'Your availability is currently set to UNAVAILABLE.',
      matchedSkills: [],
    };
  }

  // Rule 3: Restricted Professional Hazard Check (Fire, Structural Collapse, Toxic Leak)
  const isRestrictedProfessionalCategory =
    incident.category === 'Commercial Fire' ||
    incident.title.toLowerCase().includes('fire') ||
    incident.description.toLowerCase().includes('toxic') ||
    incident.description.toLowerCase().includes('collapse');

  if (isRestrictedProfessionalCategory || incident.ineligibleReason) {
    return {
      isEligible: false,
      reason: incident.ineligibleReason || 'Professional response required.',
      matchedSkills: [],
    };
  }

  // Rule 4: Match Verified Skills Only (Pending skills DO NOT unlock incidents!)
  const verifiedSkillNames = skills
    .filter((s) => s.status === 'VERIFIED')
    .map((s) => s.name);

  const matchedSkills: string[] = [];

  incident.requiredSkills.forEach((req) => {
    // Check direct or category skill matches
    const hasMatch = verifiedSkillNames.some(
      (vName) =>
        vName.toLowerCase().includes(req.toLowerCase()) ||
        req.toLowerCase().includes(vName.toLowerCase()) ||
        (req === 'First Aid' && vName.includes('First Aid')) ||
        (req === 'Community Support' && (vName.includes('Community') || vName.includes('Shelter')))
    );

    if (hasMatch) {
      matchedSkills.push(req);
    }
  });

  if (matchedSkills.length === 0) {
    return {
      isEligible: false,
      reason: 'No verified skill match for the required assistance roles.',
      matchedSkills: [],
    };
  }

  // All safety checks passed
  return {
    isEligible: true,
    reason: `Your verified skills (${matchedSkills.join(', ')}) match this assistance request.`,
    matchedSkills,
  };
}
