const rawBaseUrl = import.meta.env.VITE_R2_PUBLIC_BASE_URL?.trim() ?? '';
export const r2BaseUrl = rawBaseUrl.replace(/\/+$/, '');

const filenames = [
  'chu-re-chan-dung.jpg',
  'co-dau-ben-vai.jpg',
  'om-nhau-hoang-hon.jpg',
  'dao-da-tren-cao.jpg',
  'co-dau-vach-da.jpg',
  'nam-tay-can-canh.jpg',
  'nang-co-dau.jpg',
  'trao-hoa-ben-da.jpg',
  'chu-re-ben-vach-da.jpg',
  'co-dau-ben-bien.jpg',
  'doi-minh-giua-da.jpg',
  'co-dau-nhin-bien.jpg',
  'co-dau-giua-da.jpg',
  'nu-hon-can-canh.jpg',
  'co-dau-tua-da.jpg',
  'khoanh-khac-cau-hon.jpg',
  'chu-re-dinh-da.jpg',
  'doi-minh-den-trang.jpg',
  'theo-sau-khan-voan.jpg',
  'nam-tay-tren-da.jpg',
  'nu-hon-duoi-voan.jpg',
  'ben-nhau-nhin-bien.jpg',
  'nam-tay-doi-da.jpg',
  'doi-minh-vach-bien.jpg',
  'xuong-doi-ben-bien.jpg',
  'nu-hon-voan-den-trang.jpg',
  'di-qua-vach-da.jpg',
  'co-dau-cuoi-hoa.jpg',
  'co-dau-quay-lung.jpg',
  'co-dau-om-hoa.jpg',
  'doi-minh-tren-dinh.jpg',
  'nam-tay-nhin-bien.jpg',
  'co-dau-ngoi-ben-da.jpg',
  'nam-tay-duong-doi.jpg',
  'cam-hoa-ben-bien.jpg',
  'co-dau-chu-re-ben-bien.jpg',
  'di-xuong-bai-bien.jpg',
  'chu-re-nhin-lai.jpg',
  'doi-minh-ben-vach-da.jpg',
  'nu-hon-tren-doi.jpg',
  'co-dau-tren-mom-da.jpg',
  'co-dau-khoe-nhan.jpg',
];

function encodeKey(key: string) {
  return key.split('/').map(encodeURIComponent).join('/');
}

export const photos = filenames.map((filename, index) => {
  const key = `wedding/photos/${filename}`;
  return {
    id: filename,
    filename,
    number: index + 1,
    key,
    src: r2BaseUrl ? `${r2BaseUrl}/${encodeKey(key)}` : '',
    alt: `Ảnh Pre Wedding của Trần Đăng Khoa và Bùi Thị Thuý Duy, ảnh ${index + 1}`,
  };
});

const videoKey = 'wedding/video/phim-cuoi.mp4';
export const weddingVideoUrl = r2BaseUrl ? `${r2BaseUrl}/${videoKey}` : '';
export const photoCount = photos.length;
