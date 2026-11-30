import * as Minio from "minio";

import { montarEndpointStorage } from "@/config/storage";

// Servico de upload de imagens das questoes no MinIO/S3.
export class MinioService {
  private minioClient: Minio.Client;
  private bucketName = "anatoquizup-imagens";

  constructor() {
    const endpointRaw = process.env.MINIO_ENDPOINT || "localhost";
    const apiPort = process.env.MINIO_API_PORT || "9000";
    const temProtocoloExplicito = /^https?:\/\//i.test(endpointRaw);

    let hostname: string;
    let port: number | undefined;
    let useSSL: boolean;

    if (temProtocoloExplicito) {
      // Endpoint com protocolo explicito (ex.: "http://minio:9000" do compose de
      // producao): SSL/porta vem do protocolo real, nao de NODE_ENV.
      ({ hostname, port, useSSL } = montarEndpointStorage(endpointRaw, apiPort));
    } else {
      // Regra historica (homologacao/Railway pode mandar o endpoint sem protocolo,
      // ex. "xxx.up.railway.app"): SSL inferido de NODE_ENV, sem porta quando SSL
      // (usa a 443 padrao). Preservada para nao quebrar upload na homologacao.
      hostname = endpointRaw;
      useSSL = process.env.NODE_ENV === "production";
      port = useSSL ? undefined : Number.parseInt(apiPort, 10);
    }

    this.minioClient = new Minio.Client({
      endPoint: hostname,
      port,
      useSSL,
      accessKey: process.env.MINIO_ROOT_USER || "",
      secretKey: process.env.MINIO_ROOT_PASSWORD || "",
    });
  }

  // Envia a imagem ao bucket com nome unico e retorna sua URL publica.
  async uploadImagem(arquivo: Express.Multer.File): Promise<string> {
    // Prefixa com timestamp e troca espacos por "_" para evitar colisao/URL quebrada.
    const nomeOriginalLimpo = arquivo.originalname.replace(/\s/g, "_");
    const nomeArquivo = `${Date.now()}-${nomeOriginalLimpo}`;

    await this.minioClient.putObject(this.bucketName, nomeArquivo, arquivo.buffer, arquivo.size, {
      "Content-Type": arquivo.mimetype,
    });

    return this.gerarUrlPublica(nomeArquivo);
  }

  // Monta a URL publica do objeto conforme o ambiente/configuracao.
  private gerarUrlPublica(nomeArquivo: string): string {
    // URL publica explicita tem prioridade (ex.: CDN/dominio proprio).
    const publicUrl = process.env.MINIO_PUBLIC_URL;
    if (publicUrl) {
      const base = publicUrl.replace(/\/$/, "");
      return `${base}/${this.bucketName}/${nomeArquivo}`;
    }

    const endpointRaw = process.env.MINIO_ENDPOINT;

    // Em producao o endpoint ja inclui a porta/dominio final.
    if (process.env.NODE_ENV === "production") {
      return `${endpointRaw}/${this.bucketName}/${nomeArquivo}`;
    }

    // Em desenvolvimento concatena a porta da API explicitamente.
    const porta = process.env.MINIO_API_PORT;
    return `${endpointRaw}:${porta}/${this.bucketName}/${nomeArquivo}`;
  }
}
