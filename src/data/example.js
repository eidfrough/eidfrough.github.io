import { byId } from "./scholarships.js";
import { EMPTY, newApplication, uid } from "../lib/store.jsx";
// A made-up applicant, so visitors can see a filled workspace.
export function example() {
  const profile = { ...EMPTY.profile, name: "Alex Morgan (example)", nationality: "KE", residence: "KE", dob: "1998-05-12", target: "Master's", field: "Data science", highest: "Bachelor's", grade: "3.72 / 4.00", hours: "3100", languages: "IELTS 7.5", goals: "Improve how county governments use health data." };
  const story = { id: uid(), title: "Clinic data clean-up", theme: "Leadership", situation: "Six clinics reported the same patients twice, so stock orders were wrong.", action: "I wrote one shared checklist and trained 14 record officers over three weeks.", result: "Duplicate records fell from 19% to 4% in two months.", proof: "Letter from the county health office" };
  const a = newApplication(byId("gates-cambridge"), profile);
  Object.assign(a, { programme: "MPhil in Population Health Sciences", readOfficial: true });
  const q = a.prompts[3]; q.stories = [story.id]; q.text = "Six clinics in my county were reporting the same patients twice, so medicine orders were wrong every month. I wrote one shared checklist, tested it with the busiest clinic, and trained 14 record officers over three weeks. Duplicate records fell from 19% to 4% in two months. The hardest part was persuading two senior officers that the old forms had to go, so I asked them to redesign the last page themselves.";
  return { version: 1, profile, stories: [story], applications: [a], documents: { passport: "ready", transcripts: "requested" } };
}
