// Exam photo and signature presets for /image-resizer/ (search research of 12 Dec 2026, item 2).
// Every rule is copied from the exam's own latest notice, read on the date below. The PDFs are kept in
// revenue-hq/research/tool_sites_search_2026-12-12/exam-notices. Re-read the notice before changing a number,
// and change READ with it. tests/unit/exam-uploads.test.mjs keeps every entry complete and inside the notice's range.
//
// Pixels: a notice that gives only centimetres is converted at 200 DPI (the scan resolution IBPS asks for).
// grow: true when the notice fixes no pixel size, or calls it "preferred" or a minimum, so the page may enlarge the
// picture (same shape) when a plain signature stays under the minimum KB even at full quality. Up to 3 times the
// pixels, or maxScale where the notice fixes no pixel size at all.
// fit: "cover" crops a photo to the frame from the centre; "contain" fits the whole signature on white, never cutting ink.

const READ = "2026-12-12";

const sources = {
  ssc: { label: "SSC notice for CHSL 2026, 7 September 2026", url: "https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_chsle_2026.pdf" },
  rrb: { label: "RRB CEN 09/2026, posted 5 November 2026", url: "https://rrb.indianrailways.gov.in/-/image/1793953984257Detailed_CEN_09-2026_English_Version.pdf/examsDocuments" },
  ibps: { label: "IBPS CRP CSA-XVI (Clerk) notification, 1 August 2026", url: "https://www.ibps.in/wp-content/uploads/Notification_CRP_CSA_XVI-Final.pdf" },
  upsc: { label: "UPSC instructions for uploading photo and signature, for CSE 2026 (notice 05/2026-CSE)", url: "https://upsconline.nic.in/caf/assets/PDF/instruction-photo-signature-upload-upsc.pdf" },
  tgpsc: { label: "TGPSC notification 07/G/ES/2026, 28 October 2026", url: "https://websitenew.tgpsc.gov.in/preview/RElSRUNUUkVDUlVJVE1FTlROT1RJLzA3LUctMjAyNi1NUFNPLU5PVElGTjIwMjYxMDI4MjI1NDE2LnBkZg==r95v17a0y2d8i13v" },
};

const cm = (x) => Math.round((x / 2.54) * 200); // centimetres to pixels at 200 DPI

const presets = [
  {
    id: "ssc-signature", exam: "SSC", item: "Signature", kind: "signature", fit: "contain",
    width: cm(6), height: cm(2), minKB: 10, maxKB: 20, grow: true, file: "signature.jpg", source: "ssc",
    rule: "JPEG, 10 to 20 KB, about 6.0 × 2.0 cm.",
    note: "Annexure IV of the same notice says 4.0 × 2.0 cm. SSC takes your photo live through the camera while you apply, so there is no photo to resize.",
  },
  {
    id: "rrb-signature", exam: "RRB", item: "Signature", kind: "signature", fit: "contain",
    width: cm(3.5), height: cm(2), minKB: 30, maxKB: 49, grow: true, file: "signature.jpg", source: "rrb",
    rule: "JPG, 30 to 49 KB, at least 140 × 60 pixels, black ink on white paper, centred in a 35 × 20 mm box.",
    note: "RRB takes your photo live through the webcam or the phone's front camera, so there is no photo to resize. Read from CEN 09/2026. The NTPC and Station Master notices could not be downloaded to check.",
  },
  {
    id: "ibps-photo", exam: "IBPS", item: "Photo", kind: "photo", fit: "cover",
    width: 200, height: 230, minKB: 20, maxKB: 50, grow: true, file: "photo.jpg", source: "ibps",
    rule: "JPG, 200 × 230 pixels (preferred), 20 to 50 KB, recent colour passport style photo on a light, preferably white, background.",
    note: "IBPS also captures a live photo by webcam or phone while you apply. The PO notice of 1 July 2026 has the same sizes.",
  },
  {
    id: "ibps-signature", exam: "IBPS", item: "Signature", kind: "signature", fit: "contain",
    width: 140, height: 60, minKB: 10, maxKB: 20, grow: true, file: "signature.jpg", source: "ibps",
    rule: "JPG, 140 × 60 pixels (preferred), 10 to 20 KB, black ink on white paper, not in capital letters.",
  },
  {
    id: "ibps-thumb", exam: "IBPS", item: "Left thumb impression", kind: "signature", fit: "contain",
    width: 240, height: 240, minKB: 20, maxKB: 50, grow: true, file: "thumb.jpg", source: "ibps",
    rule: "JPG, 240 × 240 pixels (3 × 3 cm at 200 DPI, preferred), 20 to 50 KB, black or blue ink on white paper.",
  },
  {
    id: "ibps-declaration", exam: "IBPS", item: "Handwritten declaration", kind: "signature", fit: "contain",
    width: 800, height: 400, minKB: 50, maxKB: 100, grow: true, file: "declaration.jpg", source: "ibps",
    rule: "JPG, 800 × 400 pixels (10 × 5 cm at 200 DPI, preferred), 50 to 100 KB, in English, black ink, not in capital letters.",
  },
  {
    id: "upsc-photo", exam: "UPSC", item: "Photo", kind: "photo", fit: "cover",
    width: cm(3.5), height: cm(4.5), minKB: 20, maxKB: 200, grow: true, maxScale: 5, file: "photo.jpg", source: "upsc",
    rule: "jpg named photo, 20 to 200 KB, recent, plain white background, face covering at least 75% of the photo, not signed.",
    note: "UPSC gives no pixel size, so passport size 3.5 × 4.5 cm is used. A live photo is also captured and matched with this one.",
  },
  {
    id: "upsc-signature", exam: "UPSC", item: "Signature, three times", kind: "signature", fit: "contain",
    width: 450, height: 450, minKB: 20, maxKB: 100, grow: false, file: "signature.jpg", source: "upsc",
    rule: "jpg named signature, 20 to 100 KB, 350 to 500 pixels, three signatures one below the other in one image, black ink on plain white paper.",
  },
  {
    id: "tgpsc-photo", exam: "TGPSC", item: "Photo", kind: "photo", fit: "cover",
    width: cm(3.5), height: cm(4.5), minKB: 100, maxKB: 200, grow: true, maxScale: 5, file: "photo.jpg", source: "tgpsc",
    rule: "JPG or PNG, 100 to 200 KB, recent colour passport size photo, not older than 3 months before the last date to apply.",
    note: "TGPSC's OTR user guide (January 2026) says 4 to 50 KB and 3.5 × 4.5 cm instead. Check what the form you upload to asks for.",
  },
  {
    id: "tgpsc-signature", exam: "TGPSC", item: "Signature", kind: "signature", fit: "contain",
    width: cm(3.5), height: cm(1.5), minKB: 20, maxKB: 30, grow: true, file: "signature.jpg", source: "tgpsc",
    rule: "JPG or PNG, 20 to 30 KB, scanned specimen signature.",
    note: "TGPSC's OTR user guide (January 2026) says 1 to 30 KB and 3.5 × 1.5 cm instead.",
  },
];

module.exports = { READ, sources, presets, cm };
