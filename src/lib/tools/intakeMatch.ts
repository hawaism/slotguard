import { BOOKED_APPOINTMENTS, PROVIDERS, type BookedAppointment } from "@/lib/fixtures/syntheticClinic";
import type { IntakeCheck, Provider, TriageOutput } from "@/lib/schemas/slotguard";

function mentionsProvider(mentions: string[], provider: Provider): boolean {
  const firstName = provider.name.replace(/^Dr\.\s*/, "").split(" ")[0].toLowerCase();
  return mentions.some((p) => {
    const v = p.toLowerCase();
    return v.includes(provider.lastName.toLowerCase()) || v.includes(firstName) || (provider.type === "hygienist" && /hygien|rdh/.test(v)) || (provider.type === "dentist" && /dentist/.test(v));
  });
}

function mentionsPatient(patientName: string | null, appt: BookedAppointment): boolean {
  if (!patientName?.trim()) return false;
  return patientName.toLowerCase().includes(appt.lastName.toLowerCase());
}

function treatmentMatches(stated: string | null, keys: string[]): boolean {
  if (!stated?.trim()) return false;
  const s = stated.toLowerCase();
  return keys.some((k) => s.includes(k) || k.includes(s));
}

function providerOf(appt: BookedAppointment): Provider {
  return PROVIDERS[appt.providerId];
}

/**
 * The Intake agent extracts the note. This tool checks that extraction against today's book.
 * The run stops only when the patient or that patient's doctor is not on the schedule.
 */
export function lookupBookedAppointment(parse: TriageOutput): IntakeCheck {
  const named = BOOKED_APPOINTMENTS.filter((a) => mentionsPatient(parse.patientName, a));
  const doctorAppts = BOOKED_APPOINTMENTS.filter((a) => mentionsProvider(parse.allowedProviders, providerOf(a)));
  const statedDoctor = parse.allowedProviders.length ? parse.allowedProviders.join(", ") : null;

  const base = {
    patientName: parse.patientName,
    providerName: statedDoctor,
    treatment: parse.treatment,
    cancelReason: parse.cancelReason,
  };

  if (named.length === 1) {
    const appt = named[0];
    const provider = providerOf(appt);
    if (!mentionsProvider(parse.allowedProviders, provider)) {
      const reason = statedDoctor
        ? `${appt.patientName} is booked with ${provider.shortName} for a ${appt.treatment}, not with ${statedDoctor}.`
        : `${appt.patientName} is booked with ${provider.shortName} for a ${appt.treatment}. The note doesn't name the doctor.`;
      return {
        ...base,
        matched: false,
        bookedPatient: appt.patientName,
        bookedProvider: provider.shortName,
        bookedTreatment: appt.treatment,
        reasons: [reason],
        notes: [],
        feedback: `${reason} Please correct the note and send it again.`,
      };
    }
    const notes: string[] = [];
    if (!treatmentMatches(parse.treatment, appt.treatmentKeys)) {
      notes.push(
        parse.treatment?.trim()
          ? `The note says "${parse.treatment}", but ${appt.patientName} is booked for a ${appt.treatment}.`
          : `The note doesn't name the treatment. ${appt.patientName} is booked for a ${appt.treatment}.`,
      );
    }
    if (!parse.cancelReason?.trim()) notes.push("The note doesn't say why the appointment was cancelled.");
    return {
      ...base,
      matched: true,
      providerName: provider.shortName,
      bookedPatient: appt.patientName,
      bookedProvider: provider.shortName,
      bookedTreatment: appt.treatment,
      feedback: null,
      reasons: [],
      notes,
    };
  }

  const reasons: string[] = [];
  if (!parse.patientName?.trim()) reasons.push("The note doesn't name the patient.");
  else reasons.push(`No patient named ${parse.patientName} is booked today.`);
  if (!statedDoctor) reasons.push("The note doesn't name the doctor.");
  else if (doctorAppts.length === 0) reasons.push(`No doctor named ${statedDoctor} is on today's schedule.`);
  else {
    const booked = `${providerOf(doctorAppts[0]).shortName} is booked today with ${doctorAppts.map((a) => a.patientName).join(", ")}`;
    reasons.push(parse.patientName?.trim() ? `${booked}, not with ${parse.patientName}.` : `${booked}.`);
  }

  return {
    ...base,
    matched: false,
    bookedPatient: null,
    bookedProvider: null,
    bookedTreatment: null,
    reasons,
    notes: [],
    feedback: `${reasons.join(" ")} Please check the name and the doctor, then send the note again.`,
  };
}
