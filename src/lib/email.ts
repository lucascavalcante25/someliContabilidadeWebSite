import emailjs from "@emailjs/browser";

interface MensagemContato {
  nome: string;
  email: string;
  mensagem: string;
}

/** Envia para o e-mail do escritório pelo EmailJS. Lança erro se o serviço recusar (ex.: Gmail desconectado). */
export function enviarContato({ nome, email, mensagem }: MensagemContato) {
  return emailjs.send(
    "service_lj261ha",
    "template_3l0y5ko",
    {
      from_name: nome,
      from_email: email,
      to_name: "Equipe Someli Contabilidade",
      message: mensagem,
      reply_to: email,
    },
    { publicKey: "HGFKatXCyz7Fo4OA5" },
  );
}
