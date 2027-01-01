import { SUPPORT_EMAIL } from './contact';
import { LegalLayout, Section } from './LegalLayout';

/** What the game stores, as of the code in apps/server/src/game (rooms in memory, usage.ts for the stats tables). */
export function PrivacyPage() {
  return (
    <LegalLayout title="سياسة الخصوصية">
      <p className="text-[13px] text-white/70">آخر تحديث: 1 يناير 2027</p>

      <Section title="باختصار">
        <p>
          «جاوب أو بادل» لعبة أسئلة جماعية. تقدر تلعب كضيف بدون أي حساب، أو تسجّل دخولك بـGoogle اختياريًا عشان يظهر اسمك وصورتك في اللعبة. ما نطلب
          رقمك أو موقعك أو جهات اتصالك، وما فيها إعلانات ولا أدوات تتبّع، ولا نبيع بياناتك ولا نشاركها لأغراض تسويقية.
        </p>
      </Section>

      <Section title="اللي يُحفظ أثناء اللعب">
        <ul className="list-disc space-y-1.5 ps-5">
          <li>
            <b className="text-white">أسماء اللاعبين والفرق</b> اللي تكتبها بنفسك. تظهر لباقي اللاعبين في نفس الغرفة، وتبقى في ذاكرة السيرفر فقط
            طول عمر الغرفة، وتُحذف لما تُغلق الغرفة، أو بعد أكثر من 30 دقيقة خمول إذا ما فيها جهاز متصل أو اللعبة منتهية. ما تُحفظ في قاعدة البيانات.
          </li>
          <li>
            <b className="text-white">كود الغرفة وحالتها</b> (النقاط والأسئلة المعروضة والإجابات) لنفس المدة.
          </li>
        </ul>
      </Section>

      <Section title="تسجيل الدخول بـGoogle (اختياري)">
        <p>
          إذا اخترت «المتابعة باستخدام Google» ناخذ من Google، بموافقتك، اسمك وبريدك الإلكتروني وصورة حسابك ومعرّف حسابك عندهم، ونحفظها في قاعدة
          بياناتنا مع جلسة دخولك ومعرّف جهازك، عشان يظهر اسمك وصورتك في اللعبة ويرجع حسابك على نفس الجهاز. ما ناخذ كلمة مرورك ولا نوصل لبريدك أو
          ملفاتك، وما ننشر شي باسمك. تسجيل الدخول هذا ما يعطي أي صلاحية إدارية. تقدر تسجّل خروجك أو تحذف حسابك وبياناته نهائيًا من «حسابي» في
          اللعبة، وتقدر تلغي وصول اللعبة من إعدادات حسابك في Google. اللعب كضيف ما يجمع أيًا من هذا.
        </p>
      </Section>

      <Section title="النقاط والمتجر والتحديات">
        <p>
          إذا سجّلت بـGoogle نحفظ في حسابك: رصيد نقاطك، وسجل معاملاتك (المبلغ وسببه وتاريخه ورصيدك بعده)، وعدد ألعابك اليوم والإضافية، وفتحك
          لطور «جاوب أو بادل أو اعكس»، ومشترياتك التجميلية (إطارات وألوان اسم وشعارات) واللي مجهّزه منها — ويظهر المجهّز مع اسمك أو اسم فريقك
          لباقي اللاعبين في اللوبي والمباراة — ومكافأتك اليومية وسلسلة أيامك، وتقدّم تحدياتك اليومية واللي استلمته منها. الفوز بمباراة كاملة يعطي
          كل عضو مسجّل في الفريق الفائز +10 نقاط كاملة لا تُقسم، والفائز الفردي وحده +10، والخسارة والتعادل لا ينقصان رصيدك إطلاقاً؛ الخصومات
          الوحيدة مشتريات تختارها بنفسك من المتجر، وكلها مبينة في سجل معاملاتك.
        </p>
        <p>
          أما الضيف فلا نقاط محفوظة ولا متجر ولا مكافآت له، ونستخدم معرّف جهازه العشوائي فقط لعدّ ألعابه اليومية (3 ألعاب مجانية كل يوم بتوقيت
          السعودية) ومنع تجاوزها، بدون ربطه باسم أو هوية. حذف حسابك من «حسابي» يحذف نقاطك ومعاملاتك ومشترياتك وتحدياتك معه نهائيًا.
        </p>
      </Section>

      <Section title="بث الستريمر (Kick وTwitch)">
        <p>
          اللعبة نفسها ما تحتاج حساب. في وضع البث يقدر الستريمر يسجّل دخول بحسابه في Kick عشان نربط اللعبة بقناته؛ وقتها ناخذ من Kick،
          بموافقته، الاسم الظاهر والصورة واسم المستخدم ومعلومات الملف العامة، ونستخدمها بس لمعرفة القناة وقراءة تعليقات البث العامة للعبة. أما Twitch
          فما فيه تسجيل دخول: الستريمر يكتب اسم قناته، وتقرأ صفحة البث تعليقات الشات العامة من متصفحه، ونحفظ اسم قناة Twitch وعدد لاعبي شاتها ضمن
          إحصائيات البث. ما ننشر شي باسم الستريمر، ولا نوصل لرسائله الخاصة، ولا نبيع هذي البيانات أو نشاركها. يقدر يلغي ربط Kick من «تسجيل خروج» في صفحة
          البث أو من إعدادات حسابه في Kick.
        </p>
      </Section>

      <Section title="اللي يُحفظ على جهازك">
        <p>
          يحفظ التطبيق على جهازك معرّفًا عشوائيًا ورمز الغرفة الحالية واختيارك للدخول (ضيف أو Google)، عشان لو انقطع النت أو أعدت فتح التطبيق ترجع
          لنفس مقعدك في الفريق. وهذا المعرّف نفسه يُستخدم لعدّ ألعاب الضيف اليومية. وإذا سجّلت بـGoogle يرتبط هذا المعرّف بحسابك عندنا، ويحفظ المتصفح ملف جلسة دخولك. تقدر تمسح هذا كله بحذف التطبيق
          أو مسح بيانات المتصفح، وحذف حسابك من «حسابي» يمسح بيانات الحساب من قاعدة بياناتنا.
        </p>
      </Section>

      <Section title="إحصائيات الاستخدام">
        <p>نخزّن في قاعدة بياناتنا إحصائيات مجهولة الهوية لنعرف كم لعبة تُلعب وأي الفئات أحب للاعبين:</p>
        <ul className="list-disc space-y-1.5 ps-5">
          <li>المعرّف العشوائي أعلاه مع نوع المنصة (ويب أو iOS أو Android) وتاريخ اليوم وعدد مرات الفتح.</li>
          <li>بيانات كل لعبة: نوعها والفئات المختارة وعدد الجولات والنتيجة. بدون أسماء لاعبين.</li>
        </ul>
        <p>هذي البيانات ما تُربط بهويتك، وما نستخدمها لتتبعك عبر تطبيقات أو مواقع ثانية.</p>
      </Section>

      <Section title="سجلات السيرفر">
        <p>
          مثل أي موقع، يسجّل السيرفر طلبات الاتصال (التاريخ والمسار وعنوان IP) لتشغيل الخدمة وحمايتها من الإساءة. قد تمر الاتصالات عبر خدمة
          Cloudflare المسؤولة عن الحماية والتسريع. نسخة الويب تحمّل خط Tajawal من Google Fonts، أما التطبيق فالخط داخله.
        </p>
      </Section>

      <Section title="تحديث التطبيق">
        <p>
          عند فتح تطبيق الجوال يسأل سيرفرنا (jawabbadel.com) إذا فيه تحديث لشاشات اللعبة، ويرسل رقم نسخة التطبيق ومعرّف تحديث عشوائي. ما يُرسل أي
          شي عن اسمك أو لعبتك، ولا يُرسل لأي جهة خارجية.
        </p>
      </Section>

      <Section title="الأطفال">
        <p>اللعبة مناسبة لكل الأعمار، واللعب كضيف ما يجمع معلومات شخصية. تسجيل الدخول بـGoogle اختياري للبالغين أصحاب الحساب، واللاعب يقدر يكتب الاسم اللي يبغاه بدل اسمه الحقيقي.</p>
      </Section>

      <Section title="حقوقك">
        <p>
          إذا سجّلت بـGoogle تقدر تحذف حسابك وبياناته من «حسابي» في اللعبة. ولأي سؤال أو طلب بخصوص الخصوصية راسلنا على{' '}
          <a className="text-q-cyan underline" href={`mailto:${SUPPORT_EMAIL}`} dir="ltr">
            {SUPPORT_EMAIL}
          </a>
          . إذا غيّرنا هذي السياسة بنحدّث التاريخ أعلاه.
        </p>
      </Section>

      <Section title="Summary (English)">
        <div dir="ltr" className="space-y-2 text-left">
          <p>
            Jawab aw Badel is a team trivia game. You can play as a guest with no account, or optionally sign in with Google, in which case we receive
            and store (with your consent) your name, email, profile picture and Google account id, plus your session and device identifier, only to
            show your name and picture in the game; you can sign out or delete the account and its data from «حسابي» in the game. In the streaming mode a streamer may sign in with Kick, and
            we then receive (with their consent) the display name, avatar, username and public profile info, used only to connect the game to their
            channel and read the public chat. Twitch needs no sign-in: the streamer enters a channel name, the stream page reads its public chat from
            their browser, and we store that channel name and its player count in stream statistics — never to post on their behalf or read private messages; they can disconnect at any time. There are no ads or third-party trackers, and we do not sell or share personal data. Names
            you type are shown to the other players in your room and live only in server memory until the room closes, or is deleted after more than 30 idle minutes when no device is connected or the game has ended.
          </p>
          <p>
            Signed-in players also have points: we store the balance, a transaction history (amount, reason, date, balance after), daily and extra
            games, the triple-mode unlock, cosmetic purchases and what is equipped (shown with your name in the lobby and match), the daily reward
            and streak, and daily-challenge progress. Winning a full match gives every signed-in member of the winning team the full +10 points
            (never split), the solo winner alone gets +10, and losing or drawing never deducts anything; the only deductions are purchases you
            choose in the store. Guests have no saved points or store; their random device identifier is used only to count their 3 free daily
            games. Deleting your account deletes all of this with it.
          </p>
          <p>
            We store a random, anonymous per-install identifier on your device (to keep your seat after a reconnect) and, in our database, anonymous
            usage statistics: that identifier with the platform and date, and per-game figures (mode, categories, rounds, score) without player names.
            Our server keeps standard request logs (including IP addresses) to run and protect the service. The mobile app checks our own server for
            updates to the game screens. Questions:{' '}
            <a className="text-q-cyan underline" href={`mailto:${SUPPORT_EMAIL}`}>
              {SUPPORT_EMAIL}
            </a>
            .
          </p>
        </div>
      </Section>
    </LegalLayout>
  );
}
