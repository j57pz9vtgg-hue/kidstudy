const levels = ["Starters", "Movers", "Flyers"],
  bands = ["Pre A1", "A1", "A2"];
const skills = [
  "Từ vựng",
  "Ngữ pháp",
  "Phonics",
  "Listening",
  "Reading & Writing",
  "Speaking",
];
const skillIcons = [
  "book-a",
  "languages",
  "audio-lines",
  "headphones",
  "book-open-text",
  "mic",
];
const contests = ["Violympic", "VioEdu", "Kangaroo", "Trạng Nguyên"];
const words = "apple book ball cat dog fish bird sun moon car star tree".split(
  " ",
);
const meanings = [
  "quả táo",
  "quyển sách",
  "quả bóng",
  "con mèo",
  "con chó",
  "con cá",
  "con chim",
  "mặt trời",
  "mặt trăng",
  "ô tô",
  "ngôi sao",
  "cây xanh",
];
const grammar = [
  ["I … a student.", "am", "is", "are"],
  ["She … a book.", "has", "have", "having"],
  ["They … happy.", "are", "is", "am"],
  ["This is … apple.", "an", "a", "two"],
  ["He … to school.", "goes", "go", "going"],
  ["We … English.", "like", "likes", "liking"],
  ["Two … are red.", "balls", "ball", "a ball"],
  ["It … a cat.", "is", "am", "are"],
];
const vietnamese = [
  ["Từ nào chỉ con vật?", "Mèo", "Cây", "Bàn"],
  ["Từ nào chỉ hoạt động?", "Chạy", "Đỏ", "Tủ"],
  ["Từ nào chứa vần “an”?", "Lan", "Lá", "Lam"],
  ["Tiếng nào có dấu sắc?", "Cá", "Cà", "Cả"],
  ["Từ nào trái nghĩa với “cao”?", "Thấp", "Dài", "Lớn"],
  ["Từ nào chỉ màu sắc?", "Xanh", "Mưa", "Nhà"],
  ["Từ nào chỉ đồ dùng học tập?", "Bút", "Đá", "Gạo"],
  ["Kết thúc câu hỏi dùng dấu gì?", "?", "!", "."],
];
const nature = [
  ["Bộ phận nào giúp cây hút nước?", "Rễ", "Hoa", "Quả"],
  ["Con nào sống dưới nước?", "Cá", "Mèo", "Gà"],
  ["Em dùng gì để nghe?", "Tai", "Mắt", "Mũi"],
  ["Khi đèn đỏ, em cần làm gì?", "Dừng lại", "Đi tiếp", "Chạy nhanh"],
  ["Đâu là một loại quả?", "Táo", "Gạo", "Nước"],
  ["Bộ phận nào giúp em nhìn?", "Mắt", "Tai", "Tay"],
  ["Con nào có cánh?", "Chim", "Chó", "Cá"],
  ["Trước khi ăn em cần làm gì?", "Rửa tay", "Đi ngủ", "Chạy bộ"],
];
function question(tuple, index, extra = {}) {
  const [prompt, correct, ...choices] = tuple;
  choices.splice(index % 3, 0, correct);
  return {
    prompt,
    correct,
    choices,
    why: `Đáp án đúng là ${correct}.`,
    ...extra,
  };
}
function english(i, skill) {
  const n = i % 12,
    w = words[n],
    a = words[(n + 1) % 12],
    b = words[(n + 2) % 12];
  const meaning = `“${w}” nghĩa là ${meanings[n]}.`;
  if (skill === 3)
    return question(["Listen and choose.", w, a, b], i, {
      audio: w,
      pictures: true,
      why: meaning,
    });
  if (skill === 1) return question(grammar[i % 8], i);
  if (skill === 2)
    return question(
      [
        `“${w}” bắt đầu bằng chữ nào?`,
        w[0],
        ...Array.from(new Set(["a", "b", "c"].filter((c) => c !== w[0]))).slice(
          0,
          2,
        ),
      ],
      i,
      { audio: w },
    );
  if (skill === 5)
    return question(["Nghe, nhắc lại và chọn từ vừa nói.", w, a, b], i, {
      audio: w,
      why: meaning,
    });
  if (skill === 4)
    return question(
      [
        `I can see a${w === "apple" ? "n" : ""} ${w}. Bạn nhỏ nhìn thấy gì?`,
        meanings[n],
        meanings[(n + 1) % 12],
        meanings[(n + 2) % 12],
      ],
      i,
      { why: meaning },
    );
  return question([`“${meanings[n]}” trong tiếng Anh là gì?`, w, a, b], i, {
    why: meaning,
  });
}
function math(i, type, grade, term) {
  const u = 10 ** (grade - 1) * (term ? 10 : 1);
  const x = [7, 4, 2, 5, 3, 6, 1, 8, 3, 5][i % 10] * u,
    y = [2, 3, 4, 5, 2, 3, 4, 1, 5, 1][i % 10] * u;
  if (type === 4)
    return question(
      [
        ["Hình vuông có mấy cạnh?", 4, 3, 5],
        ["Hình tam giác có mấy cạnh?", 3, 4, 6],
        ["Một tuần có mấy ngày?", 7, 5, 6],
        ["Một giờ có bao nhiêu phút?", 60, 30, 24],
        ["Hình tròn có bao nhiêu góc?", 0, 3, 4],
      ][i % 5],
      i,
    );
  if (type === 0)
    return question([`Số nào đứng ngay sau ${x}?`, x + 1, x, x - 1], i, {
      why: `Thêm 1 vào ${x} ta được ${x + 1}.`,
    });
  const sub = type === 2 || (type === 3 && i % 2);
  const z = sub ? x : x + y;
  const why =
    !sub && y <= 5
      ? `Đếm thêm ${y} từ ${x}: ${Array.from({ length: y }, (_, j) => x + j + 1).join(", ")}.`
      : `${x + y} − ${y} = ${x}, vì ${x} + ${y} = ${x + y}.`;
  return question(
    [
      sub ? `${x + y} − ${y} = ?` : `${x} + ${y} = ?`,
      z,
      z - 1,
      z === 10 * u ? z - 2 : z + 1,
    ],
    i,
    { why },
  );
}
function makeSet(area, title, subject, unit, variant = 0, size = 5) {
  const id = [area, subject, unit, variant, size].join("-");
  const questions = Array.from({ length: size }, (_, i) => {
    const j =
      i +
      variant +
      (area === 2 ? subject * 3 : area === 3 ? unit + subject : unit * 2);
    const topic = area === 3 ? (subject === 3 ? 1 : 0) : subject;
    if (area === 2) return english(j, unit === 6 ? i % 6 : unit);
    if (topic === 1 || topic === 3)
      return question((topic === 1 ? vietnamese : nature)[j % 8], j);
    if (topic === 2) return english(j, unit);
    return math(
      area === 1 ? i + variant : j,
      area === 3 ? 3 : unit,
      +grade.value,
      area === 1 && variant === 1,
    );
  });
  return { id, title, questions, area, subject, unit };
}
