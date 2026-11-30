/** Monochrome white & black Clerk appearance matching the renovated storefront. */
export const clerkAppearance = {
  variables: {
    colorPrimary: "#0a0a0a",
    colorBackground: "#ffffff",
    colorText: "#0a0a0a",
    colorTextSecondary: "#71717a",
    colorInputBackground: "#ffffff",
    colorInputText: "#0a0a0a",
    colorNeutral: "#0a0a0a",
    colorDanger: "#b91c1c",
    borderRadius: "12px",
    fontFamily: "var(--font-jakarta), system-ui, sans-serif",
    fontFamilyButtons: "var(--font-jakarta), system-ui, sans-serif",
  },
  elements: {
    rootBox: "font-sans",
    card: "shadow-none border border-neutral-200 rounded-3xl bg-white",
    headerTitle: "font-sans text-2xl font-semibold tracking-tight text-black",
    headerSubtitle: "text-sm text-neutral-500",
    socialButtonsBlockButton:
      "border border-neutral-300 rounded-full bg-white text-black hover:bg-neutral-50 shadow-none",
    socialButtonsBlockButtonText: "text-xs font-medium tracking-tight",
    dividerLine: "bg-neutral-200",
    dividerText: "text-xs text-neutral-400",
    formFieldLabel: "text-xs font-medium text-neutral-700",
    formFieldInput:
      "rounded-xl border-neutral-300 bg-white text-black focus:border-black",
    formButtonPrimary:
      "bg-black text-white hover:bg-neutral-800 rounded-full text-xs font-medium shadow-none",
    formButtonReset: "text-neutral-600 hover:text-black",
    footerActionLink: "text-black hover:text-neutral-600",
    footerActionText: "text-neutral-500",
    identityPreviewText: "text-black",
    identityPreviewEditButton: "text-neutral-600 hover:text-black",
    alertText: "text-neutral-700",
    otpCodeFieldInput: "rounded-xl border-neutral-300 bg-white",

    userButtonPopoverCard:
      "rounded-2xl border border-neutral-200 bg-white shadow-lg shadow-black/5",
    userButtonPopoverMain: "rounded-2xl border-0 bg-white p-1",
    userButtonPopoverUserPreview: "hidden",
    userPreview: "hidden",
    userButtonPopoverActions: "border-0 p-1",
    userButtonPopoverActionButton: "rounded-xl px-3 py-2.5 hover:bg-neutral-100",
    userButtonPopoverActionButtonText: "text-xs font-medium text-neutral-800",
    userButtonPopoverActionButtonIconBox: "text-neutral-500",
    userButtonPopoverFooter: "hidden",
    userButtonPopoverCustomItemButton:
      "rounded-xl px-3 py-2.5 hover:bg-neutral-100",

    modalBackdrop: "bg-black/50 backdrop-blur-xs",
    modalContent:
      "rounded-3xl bg-white shadow-2xl border border-neutral-200",
    modalCloseButton:
      "rounded-full text-neutral-500 hover:bg-neutral-100 hover:text-black",
    profileSectionTitleText:
      "font-sans text-lg font-semibold tracking-tight text-black",
    profileSectionTitle: "border-neutral-200",
    profileSectionContent: "text-sm text-neutral-600",
    profileSectionPrimaryButton:
      "rounded-full border border-neutral-300 text-xs font-medium hover:border-black",
    navbar: "border-neutral-200 bg-white",
    navbarButton:
      "rounded-xl text-neutral-600 hover:bg-neutral-50 hover:text-black",
    navbarButtonActive: "bg-neutral-100 text-black",
    navbarButtonIcon: "text-neutral-500",
    scrollBox: "bg-white",
    pageScrollBox: "bg-white",
    badge: "rounded-full bg-neutral-100 text-neutral-700 border-0",
    menuButton: "rounded-xl hover:bg-neutral-50",
    menuList: "rounded-2xl border border-neutral-200 bg-white shadow-lg",
    menuItem: "rounded-xl text-black hover:bg-neutral-50",
    avatarBox: "rounded-full",
    avatarImageActionsUpload: "rounded-full text-xs font-medium",
  },
} as const;
