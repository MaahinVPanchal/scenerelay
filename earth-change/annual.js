// Release boundary: annual retrieval and datasets are not included. Recognize requests without egress.
export function wantsAnnual(text,interaction){return !interaction&&/\btessera\b/i.test(String(text))&&/\b(annual|embedding|compare|comparison|change|historical|2024|2025)\b/i.test(String(text))}
export function annualIntent(){return {place:'',unsupportedYears:false};}