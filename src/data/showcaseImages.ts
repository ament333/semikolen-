export interface ShowcaseImage {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string;
  linkUrl: string | null;
  displayOrder: number;
}

export const showcaseImages: ShowcaseImage[] = [
  { id: "sample-01", title: "SEMIKOLEN.io", description: "", imageUrl: "https://picsum.photos/seed/s1/1200/750", linkUrl: null, displayOrder: 0 },
  { id: "sample-02", title: "SEMIKOLEN.ai", description: "", imageUrl: "https://picsum.photos/seed/s2/1200/750", linkUrl: null, displayOrder: 1 },
  { id: "sample-03", title: "SEMIKOLEN.org", description: "", imageUrl: "https://picsum.photos/seed/s3/1200/750", linkUrl: null, displayOrder: 2 },
  { id: "sample-04", title: "SEMIKOLEN App", description: "", imageUrl: "https://picsum.photos/seed/s4/1200/750", linkUrl: null, displayOrder: 3 },
  { id: "sample-05", title: "Engineering Platform", description: "", imageUrl: "https://picsum.photos/seed/s5/1200/750", linkUrl: null, displayOrder: 4 },
  { id: "sample-06", title: "Machine Learning API", description: "", imageUrl: "https://picsum.photos/seed/s6/1200/750", linkUrl: null, displayOrder: 5 },
  { id: "sample-07", title: "Data Pipeline", description: "", imageUrl: "https://picsum.photos/seed/s7/1200/750", linkUrl: null, displayOrder: 6 },
  { id: "sample-08", title: "Global Infrastructure", description: "", imageUrl: "https://picsum.photos/seed/s8/1200/750", linkUrl: null, displayOrder: 7 },
  { id: "sample-09", title: "Security Operations", description: "", imageUrl: "https://picsum.photos/seed/s9/1200/750", linkUrl: null, displayOrder: 8 },
  { id: "sample-10", title: "Cloud Services", description: "", imageUrl: "https://picsum.photos/seed/s10/1200/750", linkUrl: null, displayOrder: 9 },
  { id: "sample-11", title: "Design System", description: "", imageUrl: "https://picsum.photos/seed/s11/1200/750", linkUrl: null, displayOrder: 10 }
];
