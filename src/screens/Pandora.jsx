// Vin DiCarlo · Pandora's Box — separate module. Everything in the provided text, chapter by chapter,
// taught through our figüranlar's clips with a memory hook per card. Manipulative claims are flagged
// critically in each card's context note.
import BookCourse from './BookCourse.jsx';

export default function Pandora() {
  return (
    <BookCourse
      book="pb"
      title="DiCarlo · Pandora's Box"
      intro="Kitabın tamamı (26 bölüm) kitaptaki sırasıyla: sistem ve üç çizgi, sekiz tip tek tek, yaklaşma, cold read, konuşma ustalığı ve duygu dizisi, buluşmalar, bağlılık. Her kart figüranlarımızın canlandırdığı sahneler ve akılda tutma ipucuyla; her bölümde test ve sahne soruları, ayrıca tüm kitap testi ve AI. Manipülatif ya da rıza dışı öneriler kartlarda eleştirel notla işaretli ve saygılı alternatifiyle verildi; açık cinsel içerik alınmadı."
      parts={['DiCarlo']}
    />
  );
}
