/** The outline of a vehicle page's top section, shared by the section and its loading screen, so nothing moves between them. */
export const heroSection = (hasPhoto: boolean) =>
  `relative flex flex-col gap-4 md:gap-0 md:overflow-hidden md:rounded-[1.25rem] md:border md:bg-[#050505] ${hasPhoto ? "md:min-h-[26rem] md:justify-center min-[92rem]:min-h-[28rem]" : "md:grid md:grid-cols-[clamp(20rem,35%,25rem)_minmax(0,1fr)]"}`;
export const heroPicture = (hasPhoto: boolean) =>
  `relative overflow-hidden ${hasPhoto ? "-mx-4 aspect-square md:absolute md:inset-0 md:mx-0 md:aspect-auto" : "aspect-[16/10] rounded-[1.125rem] md:order-2 md:aspect-auto md:min-h-[18.75rem] md:rounded-none"}`;
export const heroWords = (hasPhoto: boolean) =>
  `relative flex min-w-0 flex-col gap-5 md:order-1 md:justify-center md:px-[1.875rem] md:py-[1.625rem] ${hasPhoto ? "md:w-[42%]" : ""}`;
