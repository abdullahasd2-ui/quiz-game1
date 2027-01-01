import { SUPPORT_EMAIL } from './contact';
import { LegalLayout, Section } from './LegalLayout';

/** Terms of use (linked from the home page and given to Kick for the streamer sign-in). */
export function TermsPage() {
  return (
    <LegalLayout title="شروط الاستخدام">
      <p className="text-[13px] text-white/70">آخر تحديث: 1 يناير 2027</p>

      <Section title="عن اللعبة">
        <p>
          «جاوب أو بادل» (jawabbadel.com وتطبيق iPhone) لعبة أسئلة جماعية مجانية: فريقان أو لعب فردي على الجوالات أو مع التلفاز، ووضع للبث يلعب فيه الستريمر مع
          متابعينه من شات Kick أو Twitch، وتحدي قنوات بين شاتين. باستخدامك للعبة أنت توافق على هذي الشروط.
        </p>
      </Section>

      <Section title="الاستخدام المقبول">
        <ul className="list-disc space-y-1.5 ps-5">
          <li>اكتب أسماء لاعبين وفرق لائقة، ولا تستخدم أسماء أو كلام فيه إساءة أو تحرّش أو عنصرية أو انتحال شخصية أحد.</li>
          <li>لا تحاول تعطّل الخدمة أو تخترقها أو ترسل طلبات آلية مزعجة للسيرفر.</li>
          <li>الستريمر مسؤول عن بثه وعن التزامه بشروط المنصة اللي يبث عليها (مثل Kick أو Twitch).</li>
        </ul>
      </Section>

      <Section title="حساب اللاعب">
        <p>
          تقدر تلعب كضيف بدون حساب، أو تسجّل دخولك بـGoogle اختياريًا ليظهر اسمك وصورتك في اللعبة. أنت مسؤول عن حسابك في Google، وتسجيل الدخول ما
          يعطيك أي صلاحية إدارية في اللعبة. تقدر تسجّل خروجك أو تحذف حسابك وبياناته من «حسابي» في أي وقت.
        </p>
      </Section>

      <Section title="النقاط والمتجر والألعاب اليومية">
        <ul className="list-disc space-y-1.5 ps-5">
          <li>لك 3 ألعاب مجانية كل يوم بتوقيت السعودية (Asia/Riyadh)، تتجدد منتصف الليل. تنحسب اللعبة عند بدء مباراة فعلية فقط، لا عند إنشاء غرفة أو الانضمام أو الانتظار في اللوبي، وكل مشارك فعلي يستهلك لعبة من حصته.</li>
          <li>الفوز بمباراة كاملة ضد خصم حقيقي يعطي كل عضو مسجّل بـGoogle في الفريق الفائز +10 نقاط كاملة لحسابه، لا تُقسم بين الأعضاء. وفي اللعب الفردي الفائز وحده ياخذ +10، وتعادل القمة لا يعطي أحداً.</li>
          <li>الخسارة والتعادل صفر خصم إطلاقاً: رصيدك لا ينقص أبداً بسبب نتيجة مباراة. الخصومات الوحيدة من رصيدك هي مشتريات تختارها بنفسك من المتجر، وكل حركة مبينة في سجل معاملاتك بسببها ورصيدك بعدها.</li>
          <li>من المتجر تقدر تشتري بالنقاط: لعبة إضافية (100 نقطة)، وفتح طور «جاوب أو بادل أو اعكس» نهائياً (500 نقطة، ومضيف الغرفة هو من يجب أن يكون قد فتحه لبدء مباراته)، وتجميليات (إطارات وألوان اسم وشعارات فرق) لا تعطي أي أفضلية في اللعب.</li>
          <li>المكافأة اليومية والتحديات اليومية وسلسلة الأيام للمسجّلين بـGoogle. الضيف يلعب ألعابه المجانية بهوية جهازه، ولا نقاط محفوظة ولا متجر ولا فتح أطوار ولا مكافآت له حتى يسجّل.</li>
          <li>النقاط افتراضية داخل اللعبة فقط: ما لها قيمة نقدية، ولا تُستبدل بمال ولا تُنقل لحساب ثاني. حذف حسابك يحذف نقاطك ومشترياتك نهائيًا.</li>
        </ul>
      </Section>

      <Section title="ربط حساب البث">
        <p>
          في وضع البث تقدر تسجّل دخول بحسابك في Kick. نستخدم هذا بس عشان نعرف حسابك (الاسم الظاهر والصورة واسم المستخدم) ونربط اللعبة بقناتك،
          وما ننشر شي باسمك ولا نوصل لرسائلك الخاصة. وتقدر تكتب اسم قناتك في Twitch بدون تسجيل دخول عشان تقرأ صفحة البث تعليقات الشات العامة من
          متصفحك. تقدر تلغي ربط Kick في أي وقت من «تسجيل خروج» في صفحة البث أو من إعدادات حسابك في Kick.
        </p>
      </Section>

      <Section title="الأسئلة والمحتوى">
        <p>
          نحاول تكون الأسئلة والأجوبة صحيحة، لكن ممكن يصير خطأ. إذا لقيت سؤال غلط راسلنا ونصلحه. شعار اللعبة وتصميمها وأسئلتها ملك لـ«جاوب أو بادل»، وأسماء
          المنصات وشعاراتها (مثل Kick وTwitch) لأصحابها.
        </p>
      </Section>

      <Section title="الخدمة كما هي">
        <p>
          نقدّم اللعبة «كما هي» وبدون ضمان إنها تشتغل دايم بدون انقطاع. ممكن نغيّر أو نوقف ميزة، أو نمنع من يسيء الاستخدام. وما نتحمل أي ضرر غير مباشر من
          استخدام اللعبة، في حدود ما يسمح به النظام.
        </p>
      </Section>

      <Section title="الخصوصية والتواصل">
        <p>
          تفاصيل البيانات في{' '}
          <a className="text-q-cyan underline" href="/privacy">
            سياسة الخصوصية
          </a>
          . إذا غيّرنا الشروط بنحدّث التاريخ أعلاه. للتواصل:{' '}
          <a className="text-q-cyan underline" href={`mailto:${SUPPORT_EMAIL}`} dir="ltr">
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      </Section>

      <Section title="Terms of Use (English)">
        <div dir="ltr" className="space-y-2 text-left">
          <p>
            Jawab aw Badel (jawabbadel.com and the iPhone app) is a free group trivia game, including a streaming mode where a streamer plays with their
            LIVE chat. By using it you agree to these terms.
          </p>
          <p>
            Use respectful names, do not attack or abuse the service, and follow the rules of the platform you stream on. Players may play as guests or optionally sign in with Google to show their name and picture, and can delete that account in the game. Streamers may sign in with
            Kick; we only use this to identify the account (display name, avatar, username) and connect the game to that channel. We never
            post on your behalf or read private messages, and you can disconnect at any time. Everyone gets 3 free games a day (Asia/Riyadh time), counted when a match actually starts. Winning a full match gives every signed-in member of the winning team the full +10 points, never split; the solo winner alone gets +10. Losing or drawing deducts nothing, ever — the only deductions are store purchases you choose (an extra game for 100, the permanent triple-mode unlock for 500, and cosmetics with no gameplay advantage), each shown in your transaction history. Guests play by device identity with no saved points, store or rewards until they sign in. Points are virtual, have no cash value and cannot be transferred; deleting your account deletes them. The game is provided as is, without warranties; we may
            change or stop features. Questions: <a className="text-q-cyan underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
          </p>
        </div>
      </Section>
    </LegalLayout>
  );
}
