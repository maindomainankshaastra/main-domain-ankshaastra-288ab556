import nameCheckCover from "@/assets/name-check-package.webp";
import correctionCover from "@/assets/name-correction-package.webp";
import blueprintCover from "@/assets/complete-name-package.webp";
import { reportMailboxInstruction } from "@/data/reportConfirmation";

export const nameReportOffers = [
  { serviceTitle: "Name Check", title: "Name Check", tab: "Name Check", badge: "Quick Check", cover: nameCheckCover, rating: "4.9", sold: "9.7k sold", description: "Check whether one chosen name aligns with the person's birth date and numerological profile.", delivery: "12–24 Hours", inclusions: ["Quick Name Compatibility Check", "Mulank & Bhagyank Overview", "Clear Yes/No Recommendation", "Expert Analysis Summary"] },
  { serviceTitle: "Name Correction", title: "Name Correction", tab: "Correction", badge: "Best Value", cover: correctionCover, rating: "5.0", sold: "9.3k sold", description: "A personalised name analysis with 2 corrected name spelling options and clear numerological guidance.", delivery: "24–48 Hours", inclusions: ["Everything in Name Check", "2 Corrected Name Spelling Options", "Rajyog and Loshu Grid Analysis", "First Name and Full Name Analysis", "Compound Number Analysis", "Call Consultation Included"] },
  { serviceTitle: "Name Correction + Complete Blueprint", title: "Complete Blueprint", tab: "Blueprint", badge: "Full Blueprint", cover: blueprintCover, rating: "5.0", sold: "9.8k sold", description: "Complete blueprint with deeper numerological guidance for your career and Feng Shui.", delivery: "24–28 Hours", inclusions: ["Everything in Name Correction", "Ideal Career Advice", "Lucky Colour and Lucky Number", "Lucky Direction", "Mulank and Bhagyank Analysis"] },
  { serviceTitle: "Complete Blueprint + Video Consultation", title: "Complete Blueprint + Video Consultation", tab: "Blueprint + Video", badge: "With Himansshu Ji", cover: blueprintCover, rating: "5.0", sold: "10k sold", description: "Complete Blueprint with a personal live video consultation and a name-related doubt session.", delivery: "24 Hours + Live Session", inclusions: ["Everything in Complete Blueprint", "20-Minute Live Video Call Consultation with Himansshu Ji", "Live Doubt Session Regarding Your Name", "Ideal Career Advice", "Numerologically Aligned Nickname", "Lucky Colour, Number & Direction"] },
];

export function nameReportConfirmation(_service: string) {
  return `Your report will be delivered by email. ${reportMailboxInstruction}`;
}