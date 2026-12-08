import { ArrowLeft, FileText, ShieldCheck } from "lucide-react";
import { SITE } from "@/config/site";
import { openCookieSettings } from "@/lib/cookieConsent";

const email = SITE.email;

export default function Legal() {
  return (
    <div className="legal-page min-h-screen bg-[#FFF9F0] text-[#5A3428]">
      <header className="legal-header">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 md:px-6 md:py-5 lg:px-8">
          <a href="/" className="footer-brand-lockup" aria-label="Voltar para a Chocolícia">
            <span className="font-display text-2xl text-[#FFF9F0]">Chocolícia</span>
          </a>
          <nav className="flex items-center gap-3 md:gap-5 text-sm" aria-label="Navegação do cabeçalho">
            <a href="/promocao" className="text-[#FFF9F0]/80 hover:text-[#F3CD73] transition">Promoção</a>
            <a href="/receitas" className="text-[#FFF9F0]/80 hover:text-[#F3CD73] transition">Receitas</a>
            <a href="/" className="legal-back-link"><ArrowLeft className="h-4 w-4" /> Início</a>
          </nav>
        </div>
      </header>

      <main>
        <section className="legal-hero px-4 py-10 md:px-6 md:py-16 lg:px-8 lg:py-20">
          <div className="mx-auto max-w-4xl">
            <p className="eyebrow !text-[#F3CD73]">Transparência e cuidado</p>
            <h1 className="mt-4 font-display text-5xl leading-[1.04] text-[#FFF9F0] md:text-7xl">Políticas e Termos</h1>
            <p className="mt-4 max-w-2xl text-base leading-8 text-[#FFF9F0]/70 md:mt-5">Estas informações explicam como a Chocolícia trata dados, pedidos e a utilização deste site.</p>
            <nav className="legal-toc mt-6" aria-label="Navegação da página legal">
              <a href="#privacidade"><ShieldCheck className="h-4 w-4" /> Política de Privacidade</a>
              <a href="#cookies"><ShieldCheck className="h-4 w-4" /> Política de Cookies</a>
              <a href="#termos"><FileText className="h-4 w-4" /> Termos de Uso</a>
            </nav>
          </div>
        </section>

        <div className="legal-content mx-auto max-w-4xl px-4 py-12 md:px-6 md:py-16 lg:px-8 lg:py-20">
          <section id="privacidade" className="legal-section scroll-mt-8">
            <div className="legal-section-heading"><ShieldCheck className="h-6 w-6 text-[#D9A83E]" /><div><p className="eyebrow">Seus dados, com respeito</p><h2>Política de Privacidade</h2></div></div>
            <p>Esta Política de Privacidade descreve como a Chocolícia — Arte dos Doces e Buffet utiliza as informações fornecidas por visitantes e clientes ao navegar pelo site, solicitar um orçamento ou entrar em contato.</p>
            <h3>1. Quais dados podemos receber</h3>
            <p>Quando você preenche o formulário de orçamento, podemos receber nome, tipo de evento, estimativa de convidados, data desejada, categoria do pedido e detalhes enviados por você. Também podemos receber dados de contato quando você fala conosco por WhatsApp ou e-mail.</p>
            <p>Quando você autoriza a medição de audiência, o Google Analytics 4 pode coletar informações sobre páginas visitadas, interações, dispositivo, navegador e identificadores online. Sem essa autorização, a tag de análise não é carregada pelo site.</p>
            <h3>2. Como utilizamos as informações</h3>
            <p>As informações são utilizadas para responder solicitações, preparar orçamentos, organizar o atendimento, melhorar a experiência no site quando a medição é autorizada e manter a segurança da operação. Não vendemos seus dados pessoais.</p>
            <h3>3. Compartilhamento e serviços parceiros</h3>
            <p>Podemos utilizar serviços de hospedagem, armazenamento e comunicação para operar o site e atender você. Quando você autoriza analytics, informações de navegação são transmitidas ao Google LLC por meio do Google Analytics 4, conforme as políticas do fornecedor.</p>
            <h3>4. Armazenamento e segurança</h3>
            <p>Adotamos medidas técnicas e organizacionais razoáveis para proteger os dados contra acesso indevido, perda ou uso incompatível com esta política. Nenhum serviço digital é completamente imune a riscos, por isso recomendamos que você não envie informações sensíveis pelo formulário ou WhatsApp.</p>
            <h3>5. Retenção e seus direitos</h3>
            <p>Guardamos as informações pelo período necessário para responder ao atendimento, cumprir obrigações aplicáveis e proteger nossos direitos. Você pode solicitar confirmação de uso, acesso, correção ou exclusão de dados pelo e-mail <a href={"mailto:" + email}>{email}</a>, sujeito às obrigações legais e à verificação da solicitação.</p>
            <h3>6. Atualizações desta política</h3>
            <p>Esta política poderá ser atualizada quando houver mudanças nos serviços, nas tecnologias utilizadas ou na legislação. A data da última atualização será indicada ao final desta página.</p>
            <p className="legal-updated">Última atualização: 8 de dezembro de 2026.</p>
          </section>

          <section id="cookies" className="legal-section legal-section-divider mt-8 pt-8 scroll-mt-8 md:mt-12 md:pt-12">
            <div className="legal-section-heading"><ShieldCheck className="h-6 w-6 text-[#D9A83E]" /><div><p className="eyebrow">Escolhas transparentes</p><h2>Política de Cookies</h2></div></div>
            <p>Cookies são pequenos arquivos armazenados no navegador. A Chocolícia utiliza apenas recursos necessários para operar o site e, quando o visitante autoriza, cookies de análise de audiência. A escolha pode ser alterada a qualquer momento em “Configurações de Cookies”, disponível no rodapé.</p>

            <h3>1. Cookies estritamente necessários</h3>
            <p>O cookie <code>app_session_id</code> é utilizado para autenticação da área administrativa após o login. Ele é protegido pelos atributos HttpOnly e SameSite=Lax e, em conexões HTTPS, Secure. Sua validade máxima é de um ano. Não é usado para rastrear visitantes nem para publicidade.</p>

            <h3>2. Registro da preferência</h3>
            <p>A escolha de cookies é guardada no armazenamento local do navegador, na chave <code>chocolicia_cookie_consent_v1</code>, por até 180 dias. Esse registro é necessário para lembrar se você aceitou ou rejeitou a medição; ele não é um cookie de publicidade ou análise. Depois desse prazo, o site solicita uma nova escolha.</p>

            <h3>3. Cookies de análise — Google Analytics 4</h3>
            <p>Somente quando o visitante aceita a medição, o site carrega o Google Analytics 4. Essa ferramenta pode gravar cookies como <code>_ga</code> e <code>_ga_*</code> para distinguir navegadores e medir o uso das páginas e recursos. A duração desses cookies foi configurada no site para até 180 dias. O fornecedor é Google LLC; consulte também a <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Política de Privacidade do Google</a>.</p>
            <p>O prazo de retenção de eventos nos sistemas do Google é controlado pela configuração da propriedade Google Analytics 4, e não pela duração do cookie no navegador. A Chocolícia deve revisar esse ajuste diretamente no painel do Google Analytics.</p>

            <h3>4. Cookies de publicidade</h3>
            <p>Atualmente, o site não carrega Google Ads nem AdSense e não utiliza cookies de publicidade dessas ferramentas. Os sinais publicitários do Google Consent Mode permanecem negados. Caso essa utilização mude, esta política e as opções de consentimento deverão ser atualizadas antes da ativação.</p>

            <h3>5. Como aceitar, rejeitar ou revogar</h3>
            <p>No primeiro acesso, você pode aceitar todos os cookies opcionais, rejeitá-los ou configurar a medição separadamente. Os cookies de análise permanecem desativados até que você os autorize. A opção “Configurações de Cookies”, no rodapé, permite alterar ou retirar sua autorização. Ao rejeitar ou revogar, o site atualiza o estado de consentimento do Google e remove os cookies de análise acessíveis no navegador.</p>
            <p className="legal-updated">Preferências lembradas por até 180 dias. Última atualização: 8 de dezembro de 2026.</p>
          </section>

          <section id="termos" className="legal-section legal-section-divider mt-8 pt-8 scroll-mt-8 md:mt-12 md:pt-12">
            <div className="legal-section-heading"><FileText className="h-6 w-6 text-[#D9A83E]" /><div><p className="eyebrow">Uma relação clara</p><h2>Termos de Uso</h2></div></div>
            <p>Ao acessar este site, você concorda com estes Termos de Uso. A escolha de cookies é independente destes termos e pode ser alterada nas Configurações de Cookies, sem impedir a navegação.</p>
            <h3>1. Informações e catálogo</h3>
            <p>As imagens, sabores, cores, formatos e valores apresentados têm caráter ilustrativo e podem variar conforme disponibilidade, personalização, quantidade e data do evento. A confirmação de um pedido depende do atendimento direto e da disponibilidade da agenda.</p>
            <h3>2. Orçamentos e pedidos</h3>
            <p>O formulário envia uma solicitação de atendimento; ele não representa, por si só, a confirmação de compra ou reserva de data. O pedido será considerado confirmado somente após alinhamento das condições, aprovação do orçamento e eventual pagamento ou sinal combinado entre as partes.</p>
            <h3>3. Prazos, entrega e condições</h3>
            <p>Prazos de produção, retirada, entrega, taxas e condições de pagamento são informados caso a caso, de acordo com o pedido e o local do evento. Alterações solicitadas depois da aprovação podem modificar prazo, disponibilidade e valor.</p>
            <h3>4. Conteúdo e propriedade intelectual</h3>
            <p>Textos, identidade visual, fotografias, marcas e demais elementos deste site pertencem à Chocolícia ou são utilizados com autorização. Não é permitido copiar, redistribuir ou utilizar esse conteúdo comercialmente sem autorização prévia.</p>
            <h3>5. Links externos e disponibilidade</h3>
            <p>O site pode apresentar links para WhatsApp, redes sociais e outros serviços de terceiros. A Chocolícia não controla a disponibilidade, políticas ou conteúdo desses serviços. Também não garante que o site funcionará sem interrupções em todos os dispositivos ou redes.</p>
            <h3>6. Alterações e contato</h3>
            <p>Podemos atualizar estes termos para refletir mudanças no negócio, no site ou na legislação. Dúvidas sobre esta página podem ser enviadas para <a href={"mailto:" + email}>{email}</a>.</p>
            <p className="legal-updated">Última atualização: 8 de dezembro de 2026.</p>
          </section>
        </div>
      </main>

      <footer className="legal-footer px-4 py-10 md:px-6 md:py-12 lg:px-8">
        <span>© {new Date().getFullYear()} Chocolícia</span>
        <a href="#privacidade">Privacidade</a>
        <a href="#cookies">Política de Cookies</a>
        <a href="#termos">Termos de Uso</a>
        <button type="button" onClick={openCookieSettings} className="cursor-pointer border-0 bg-transparent p-0 text-inherit hover:text-[#F3CD73]">Configurações de Cookies</button>
      </footer>
    </div>
  );
}
