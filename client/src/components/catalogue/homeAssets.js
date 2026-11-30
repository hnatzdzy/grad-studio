import { HOME_ALT } from './homeAlt.js';

// Decorative photos of the home page (assets/home/, see its README). They are not
// catalogue data: services and packages show the photos the API names.
const files = import.meta.glob('../../assets/home/*.jpg', {
  eager: true,
  query: '?url',
  import: 'default',
});

const URLS = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [
    path
      .split('/')
      .pop()
      .replace(/\.jpg$/, ''),
    url,
  ]),
);

export function homePhoto(key) {
  const src = URLS[key];
  if (!src) throw new Error(`assets/home has no ${key}.jpg`);
  return { key, src, alt: HOME_ALT[key] };
}

// HeroSlideshow: five slides, in the export's order.
export const HERO_SLIDES = ['hero-4', 'hero-5', 'hero-2', 'hero-1', 'hero-3'].map(homePhoto);

// Gallery: one photo per slice, each with its caption (the export's SHOTS).
export const GALLERY_FILTERS = [
  'Tất cả',
  'Kỷ yếu',
  'Tốt nghiệp',
  'Chân dung',
  'Gia đình',
  'Cặp đôi',
];

const SHOTS = [
  ['Kỷ yếu', 'ky-yeu-outdoor-2', 'Cả lớp dưới cây phượng'],
  ['Kỷ yếu', 'ky-yeu-stair-1', 'Ngồi kín bậc cầu thang'],
  ['Kỷ yếu', 'ky-yeu-class-3', 'Máy bay giấy trước bảng xanh'],
  ['Kỷ yếu', 'ky-yeu-outdoor-3', 'Bóng bay trên bãi cỏ'],
  ['Kỷ yếu', 'ky-yeu-stair-2', 'Nối nhau trên cầu thang'],
  ['Kỷ yếu', 'ky-yeu-class-2', 'Góc bàn cuối lớp'],
  ['Kỷ yếu', 'ky-yeu-outdoor-4', 'Vòng tròn trên bãi cỏ'],
  ['Kỷ yếu', 'ky-yeu-stair-4', 'Khoác vai dọc hành lang'],
  ['Kỷ yếu', 'ky-yeu-class-1', 'Nắng chiều trong lớp học'],
  ['Kỷ yếu', 'ky-yeu-outdoor-1', 'Chụm đầu dưới trời xanh'],
  ['Kỷ yếu', 'ky-yeu-stair-3', 'Nhìn qua khung cửa sổ vàng'],
  ['Kỷ yếu', 'ky-yeu-class-4', 'Chỗ ngồi bên cửa sổ'],
  ['Tốt nghiệp', 'grad-creative-2', 'Tung mũ dưới trời xanh'],
  ['Tốt nghiệp', 'grad-ceremony-4', 'Bước lên nhận bằng'],
  ['Tốt nghiệp', 'grad-family-2', 'Bố bế bổng ngày ra trường'],
  ['Tốt nghiệp', 'grad-ceremony-1', 'Giữa biển mũ tốt nghiệp'],
  ['Tốt nghiệp', 'grad-creative-4', 'Máy ảnh lấy liền và nụ cười'],
  ['Tốt nghiệp', 'grad-family-3', 'Bố mẹ đội mũ cho con'],
  ['Tốt nghiệp', 'grad-ceremony-3', 'Một mình trong hội trường'],
  ['Tốt nghiệp', 'grad-creative-1', 'Giấy bay trên bậc thang'],
  ['Tốt nghiệp', 'grad-family-1', 'Bố mẹ đứng hai bên'],
  ['Tốt nghiệp', 'grad-ceremony-2', 'Ngước lên giữa hàng ghế'],
  ['Tốt nghiệp', 'grad-creative-3', 'Áo cử nhân nằm trên cỏ'],
  ['Tốt nghiệp', 'grad-family-4', 'Giơ cao tấm bằng lúc hoàng hôn'],
  ['Chân dung', 'portrait-f-1', 'Tóc ngắn và hoa cúc'],
  ['Chân dung', 'portrait-m-1', 'Vest đen cho hồ sơ'],
  ['Chân dung', 'portrait-f-5', 'Vest đen và chú mèo xám'],
  ['Chân dung', 'portrait-m-2', 'Lát bánh mì trái tim'],
  ['Chân dung', 'portrait-f-2', 'Má hồng, tóc buộc thấp'],
  ['Chân dung', 'portrait-m-4', 'Chân dung đen trắng'],
  ['Chân dung', 'portrait-f-4', 'Tai nghe trắng, tóc mái bằng'],
  ['Chân dung', 'portrait-m-5', 'Áo len kem và mèo cam'],
  ['Chân dung', 'portrait-f-3', 'Nụ cười áp má'],
  ['Chân dung', 'portrait-m-3', 'Tờ báo che đầu'],
  ['Chân dung', 'portrait-f-6', 'Búi tóc cao và mèo đen'],
  ['Chân dung', 'portrait-m-6', 'Ánh nhìn bên chú mèo đen'],
  ['Gia đình', 'family-4', 'Trái tim quanh em bé'],
  ['Gia đình', 'family-1', 'Cả nhà cùng chống cằm'],
  ['Gia đình', 'family-pet-2', 'Cả nhà và chú chó trắng'],
  ['Gia đình', 'family-2', 'Chụm đầu trên sàn trắng'],
  ['Gia đình', 'family-6', 'Em bé tập bay'],
  ['Gia đình', 'family-pet-5', 'Chạm trán, mèo ngồi giữa'],
  ['Gia đình', 'family-5', 'Năm người, một khung hình'],
  ['Gia đình', 'family-pet-3', 'Chú chó lông vàng cười tươi'],
  ['Gia đình', 'family-pet-6', 'Nụ hôn trên đầu em bé'],
  ['Gia đình', 'family-pet-1', 'Ba gương mặt và mèo Xiêm'],
  ['Gia đình', 'family-pet-4', 'Hai bàn tay và chân mèo'],
  ['Cặp đôi', 'couple-mf-1', 'Ôm từ phía sau trên đồi'],
  ['Cặp đôi', 'couple-ff-2', 'Hai bàn tay trái tim'],
  ['Cặp đôi', 'couple-mf-3', 'Cánh đồng hoa trắng'],
  ['Cặp đôi', 'couple-mm-3', 'Nắm tay lúc hoàng hôn'],
  ['Cặp đôi', 'couple-mf-2', 'Nằm giữa đồng hoa dại'],
  ['Cặp đôi', 'couple-ff-1', 'Cõng nhau trên đồng cỏ'],
  ['Cặp đôi', 'couple-mf-6', 'Hai bông cúc vàng'],
  ['Cặp đôi', 'couple-mm-2', 'Nắm tay trên nền vải kem'],
  ['Cặp đôi', 'couple-mf-4', 'Hai bông lan trắng'],
  ['Cặp đôi', 'couple-ff-3', 'Đồi cỏ lúc chạng vạng'],
  ['Cặp đôi', 'couple-mf-5', 'Tựa lưng nhau'],
].map(([category, key, title]) => ({ category, title, ...homePhoto(key) }));

// "Tất cả" mixes every category, as the export does.
const MIX = [
  'ky-yeu-outdoor-2',
  'grad-creative-2',
  'portrait-f-1',
  'family-4',
  'couple-mf-1',
  'ky-yeu-class-3',
  'grad-family-2',
  'portrait-m-1',
  'couple-ff-2',
  'ky-yeu-stair-1',
  'grad-ceremony-4',
  'family-pet-2',
];

const MAX_SHOTS = 12;

export function galleryShots(filter) {
  if (filter === 'Tất cả') return MIX.map((key) => SHOTS.find((shot) => shot.key === key));
  return SHOTS.filter((shot) => shot.category === filter).slice(0, MAX_SHOTS);
}

// FacesGrid: object photos, then AI portraits with the kind of shoot they illustrate.
// A portrait never carries a reviewer's name.
export const FACE_OBJECTS = [
  ['goi-mu', 'Mũ tốt nghiệp'],
  ['goi-hoa', 'Hoa mừng tốt nghiệp'],
  ['goi-ao-cu-nhan', 'Áo cử nhân'],
  ['dich-vu-chan-dung', 'Hậu trường chân dung'],
  ['goi-polaroid', 'Ảnh lấy liền'],
].map(([key, title]) => ({ title, ...homePhoto(key) }));

export const FACE_PORTRAITS = [
  ['mat-1', 'Tốt nghiệp'],
  ['mat-2', 'Tốt nghiệp'],
  ['mat-3', 'Áo dài kỷ yếu'],
  ['mat-4', 'Chân dung hồ sơ'],
  ['mat-6', 'Tốt nghiệp cùng bạn'],
  ['mat-7', 'Tốt nghiệp'],
  ['mat-5', 'Chân dung hồ sơ'],
  ['mat-8', 'Tốt nghiệp'],
  ['mat-10', 'Tốt nghiệp'],
  ['mat-11', 'Chân dung hồ sơ'],
  ['mat-12', 'Tốt nghiệp cùng bạn'],
  ['mat-13', 'Chân dung'],
  ['mat-14', 'Áo dài'],
].map(([key, title]) => ({ title, ...homePhoto(key) }));

// YearbookGravity: the 18 cards in the order fixed in the assets README
// (*Replacements in the yearbook polaroids*); no private preview can come back.
export const POLAROIDS = [
  'dich-vu-tot-nghiep',
  'goi-hoa',
  'dich-vu-ky-yeu',
  'dich-vu-chan-dung',
  'dich-vu-tot-nghiep',
  'bouquet',
  'mau-ky-yeu-1',
  'goi-studio',
  'goi-mu',
  'phu-kien-hoa-mai',
  'mau-ky-yeu-2',
  'hero-1',
  'hero-3',
  'phu-kien-hoa-mai',
  'mau-ky-yeu-2',
  'thiet-bi-1',
  'gallery-tot-nghiep-4',
  'goi-hoa',
].map(homePhoto);

// The export's light crops per position, so a repeated photo does not look identical.
export const CROPS = [
  { objectPosition: '50% 50%', transform: 'scale(1)' },
  { objectPosition: '40% 40%', transform: 'scale(1.12)' },
  { objectPosition: '60% 45%', transform: 'scale(1.2)' },
  { objectPosition: '50% 30%', transform: 'scale(1.08)' },
  { objectPosition: '45% 55%', transform: 'scale(1.25)' },
];
