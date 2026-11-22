// Remaining books as standalone modules (chapters, video drill, book test, AI), plus a global "ask AI"
// over every book's cards.
import BookCourse, { AskAI } from './BookCourse.jsx';
import { Header } from '../components/ui.jsx';
import { CARDS } from '../okuma.js';

export function Pease() {
  return <BookCourse book="pease" title="Allan & Barbara Pease · Beden Dili" parts={['Pease']}
    intro="Kitabın tamamı bölüm bölüm, kitaptaki sırasıyla: kartlar, figüranlarımızın canlandırdığı videolar, bölüm testleri, tüm kitap testi ve AI." />;
}
export function Etkili() {
  return <BookCourse book="etkili" title="Etkili Beden Dili" parts={['Etkili Beden Dili']}
    intro="Kitabın her konusu sırasıyla: kartlar, videolar, konu testleri, tüm kitap testi ve AI." />;
}
export function Nlp() {
  return <BookCourse book="nlp" title="NLP göz hareketleri (eleştirel)" parts={['Etkili Beden Dili', 'Hughes', 'Wiseman ve ark. (2012)']}
    intro="NLP göz erişim ipuçları iddiası, kitaplardaki anlatımı ve Wiseman ve ark. (2012) testinin sonucu ile birlikte." />;
}
export function AskAll() {
  return (
    <div class="screen">
      <Header back title="AI’ye sor · tüm kitaplar" kicker={`${CARDS.length} kart`} />
      <AskAI cards={CARDS} title="Sherlock Gym: tüm kitaplar (Pease, Etkili, Hughes, Ekman, Pandora, NLP)" />
    </div>
  );
}
