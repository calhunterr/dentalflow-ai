// Core decision logic: given a request, decide whether to auto-book or
// escalate to the staff task queue. This mirrors the rules used in the
// standalone HTML demo, but is now the single source of truth the whole
// backend (call, online, referral) calls into.

const KNOWN_PROCEDURES = {
  clean: "Cleaning", cleaning: "Cleaning", hygiene: "Cleaning",
  whiten: "Whitening", whitening: "Whitening",
  checkup: "Checkup", "check up": "Checkup", "check-up": "Checkup", exam: "Checkup",
  filling: "Filling", cavity: "Filling",
  "root canal": "Root canal",
  invisalign: "Invisalign consult", aligner: "Invisalign consult", braces: "Invisalign consult",
  crown: "Crown", extraction: "Extraction",
};

const EMERGENCY_WORDS = [
  "emergency", "pain", "hurts", "killing me", "swollen", "swelling",
  "bleeding", "broken tooth", "knocked out",
];

const SPECIALIST_PROCEDURES = new Set(["Root canal", "Crown", "Extraction"]);

/**
 * @param {object} input
 * @param {string} [input.text] free text (call transcript or referral notes)
 * @param {string} [input.procedure] explicit procedure (online booking / referral form)
 * @param {string} [input.priority] 'Routine' | 'Urgent' (referrals)
 * @returns {{decision: 'book'|'escalate', procedure?: string, reason?: string}}
 */
function decide({ text = "", procedure, priority } = {}) {
  const lower = text.toLowerCase();

  if (EMERGENCY_WORDS.some((w) => lower.includes(w))) {
    return { decision: "escalate", reason: "possible emergency, needs callback" };
  }

  if (priority === "Urgent") {
    return { decision: "escalate", procedure, reason: "flagged urgent, needs scheduling priority" };
  }

  let proc = procedure;
  if (!proc && text) {
    const matchKey = Object.keys(KNOWN_PROCEDURES).find((k) => lower.includes(k));
    proc = matchKey ? KNOWN_PROCEDURES[matchKey] : undefined;
  }

  if (!proc) {
    return { decision: "escalate", reason: "request not recognized" };
  }

  if (SPECIALIST_PROCEDURES.has(proc)) {
    return { decision: "escalate", procedure: proc, reason: `${proc.toLowerCase()} needs specialist scheduling / clinician review` };
  }

  return { decision: "book", procedure: proc };
}

module.exports = { decide, KNOWN_PROCEDURES, EMERGENCY_WORDS, SPECIALIST_PROCEDURES };
