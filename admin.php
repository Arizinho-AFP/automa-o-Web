<?php
// admin.php - AFP Sistemas - Painel de Gestão de Clientes
// Acesse: afpsistemas.com.br/automacao/admin.php

// ============================================================
// SENHA DO PAINEL ADMIN (só você acessa)
// Troque para uma senha forte antes de subir ao servidor.
// ============================================================
$senha_admin = "afp@admin2024";

// ============================================================
// LISTA DE CLIENTES — mantenha igual ao api.php
// ============================================================
$clientes = [
    "chave-unica-iasd-araruama-2024" => [
        "slug"  => "iasd-araruama",
        "nome"  => "IASD Araruama",
        "ativo" => true,
    ],
    // "outra-chave-456" => [
    //     "slug"  => "igreja-batista-centro",
    //     "nome"  => "Igreja Batista Centro",
    //     "ativo" => true,
    // ],
];

$pasta_dados = __DIR__ . "/dados";

// ── AUTENTICAÇÃO SIMPLES ───────────────────────────────────────
session_start();

if (isset($_POST['senha'])) {
    if ($_POST['senha'] === $senha_admin) {
        $_SESSION['admin'] = true;
    } else {
        $erro_login = true;
    }
}

if (isset($_GET['sair'])) {
    session_destroy();
    header('Location: admin.php');
    exit;
}

if (!isset($_SESSION['admin'])) {
?>
<!DOCTYPE html>
<html lang="pt-br">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>AFP Sistemas — Admin</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Segoe UI', sans-serif; background: #0f172a; display: flex;
         align-items: center; justify-content: center; height: 100vh; }
  .card { background: #1e293b; border-radius: 16px; padding: 40px; width: 340px;
          border: 1px solid #334155; }
  h1 { color: #38bdf8; font-size: 22px; margin-bottom: 8px; }
  p { color: #94a3b8; font-size: 13px; margin-bottom: 28px; }
  input { width: 100%; padding: 12px 16px; background: #0f172a; border: 1px solid #334155;
          border-radius: 10px; color: #e2e8f0; font-size: 15px; margin-bottom: 16px; }
  button { width: 100%; padding: 13px; background: #0ea5e9; border: none; border-radius: 10px;
           color: white; font-size: 15px; font-weight: 600; cursor: pointer; }
  button:hover { background: #38bdf8; }
  .erro { color: #f87171; font-size: 13px; text-align: center; margin-top: 12px; }
</style>
</head>
<body>
<div class="card">
  <h1>AFP Sistemas</h1>
  <p>Painel de gestão — acesso restrito</p>
  <form method="POST">
    <input type="password" name="senha" placeholder="Senha do painel" autofocus>
    <button type="submit">Entrar</button>
  </form>
  <?php if (isset($erro_login)): ?>
    <p class="erro">Senha incorreta.</p>
  <?php endif; ?>
</div>
</body>
</html>
<?php
    exit;
}

// ── COLETA DE DADOS DOS CLIENTES ──────────────────────────────
$dados_clientes = [];
$agora = time();

foreach ($clientes as $api_key => $cliente) {
    $slug = $cliente['slug'];
    $pasta = "{$pasta_dados}/{$slug}";

    $heartbeat   = [];
    $estados     = [];
    $total_on    = 0;
    $online      = false;
    $ultimo_ping = '—';
    $minutos_off = null;

    if (is_dir($pasta)) {
        // Heartbeat
        $hb_file = "{$pasta}/heartbeat.json";
        if (file_exists($hb_file)) {
            $heartbeat = json_decode(file_get_contents($hb_file), true) ?? [];
            if (!empty($heartbeat['timestamp'])) {
                $diff = $agora - (int)$heartbeat['timestamp'];
                $online = $diff < 60; // online se pingou há menos de 60s
                $minutos_off = round($diff / 60);
                if ($diff < 60)        $ultimo_ping = "há {$diff}s";
                elseif ($diff < 3600)  $ultimo_ping = "há {$minutos_off} min";
                else                   $ultimo_ping = "há " . round($diff/3600) . "h";
            }
        }

        // Estados
        $est_file = "{$pasta}/estados.json";
        if (file_exists($est_file)) {
            $estados  = json_decode(file_get_contents($est_file), true) ?? [];
            $total_on = count(array_filter($estados, fn($v) => $v == 1));
        }
    }

    $dados_clientes[] = [
        'nome'        => $cliente['nome'],
        'slug'        => $slug,
        'api_key'     => $api_key,
        'ativo'       => $cliente['ativo'],
        'online'      => $online,
        'ultimo_ping' => $ultimo_ping,
        'ip_local'    => $heartbeat['ip_local'] ?? '—',
        'total_on'    => $total_on,
        'total_dev'   => count($estados),
        'estados'     => $estados,
    ];
}
?>
<!DOCTYPE html>
<html lang="pt-br">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>AFP Sistemas — Painel Admin</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Segoe UI', sans-serif; background: #0f172a; color: #e2e8f0; min-height: 100vh; }

  .topbar { background: #1e293b; border-bottom: 1px solid #334155; padding: 16px 32px;
            display: flex; justify-content: space-between; align-items: center; }
  .topbar h1 { font-size: 18px; color: #38bdf8; font-weight: 700; }
  .topbar span { font-size: 12px; color: #64748b; }
  .sair { color: #f87171; font-size: 13px; text-decoration: none; margin-left: 20px; }
  .sair:hover { text-decoration: underline; }

  .container { max-width: 1000px; margin: 0 auto; padding: 32px 20px; }

  .resumo { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 32px; }
  .resumo-card { background: #1e293b; border-radius: 12px; padding: 20px 24px;
                 border: 1px solid #334155; }
  .resumo-card .valor { font-size: 32px; font-weight: 700; color: #38bdf8; }
  .resumo-card .label { font-size: 12px; color: #64748b; margin-top: 4px; text-transform: uppercase; letter-spacing: 1px; }

  h2 { font-size: 14px; color: #64748b; text-transform: uppercase; letter-spacing: 1px;
       margin-bottom: 16px; font-weight: 600; }

  .cliente-card { background: #1e293b; border-radius: 14px; padding: 24px;
                  border: 1px solid #334155; margin-bottom: 16px; }
  .cliente-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; }
  .cliente-nome { font-size: 17px; font-weight: 600; color: #f1f5f9; }
  .cliente-slug { font-size: 12px; color: #475569; margin-top: 3px; }

  .badge { display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px;
           border-radius: 20px; font-size: 12px; font-weight: 600; }
  .badge-online  { background: rgba(34,197,94,0.15); color: #4ade80; }
  .badge-offline { background: rgba(248,113,113,0.15); color: #f87171; }
  .badge-inativo { background: rgba(100,116,139,0.15); color: #94a3b8; }

  .dot { width: 8px; height: 8px; border-radius: 50%; background: currentColor; }

  .cliente-info { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
  .info-item .label { font-size: 11px; color: #475569; text-transform: uppercase; letter-spacing: 0.5px; }
  .info-item .valor { font-size: 14px; color: #cbd5e1; margin-top: 4px; font-weight: 500; }

  .key-box { background: #0f172a; border: 1px solid #334155; border-radius: 8px;
             padding: 10px 14px; font-family: monospace; font-size: 12px; color: #64748b;
             margin-top: 16px; word-break: break-all; cursor: pointer; transition: 0.2s; }
  .key-box:hover { border-color: #38bdf8; color: #38bdf8; }
  .key-box::before { content: '🔑 API Key: '; color: #475569; }

  .estados-grid { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 14px; }
  .estado-item { padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 600; }
  .estado-on  { background: rgba(34,197,94,0.15); color: #4ade80; }
  .estado-off { background: rgba(51,65,85,0.5); color: #475569; }

  @media (max-width: 600px) {
    .resumo { grid-template-columns: 1fr 1fr; }
    .cliente-info { grid-template-columns: 1fr 1fr; }
  }
</style>
</head>
<body>

<div class="topbar">
  <h1>⚡ AFP Sistemas — Painel Admin</h1>
  <div>
    <span>Atualizado agora</span>
    <a href="?sair" class="sair">Sair</a>
  </div>
</div>

<div class="container">

  <?php
    $total_clientes = count($dados_clientes);
    $total_online   = count(array_filter($dados_clientes, fn($c) => $c['online']));
    $total_ativos   = count(array_filter($dados_clientes, fn($c) => $c['ativo']));
  ?>

  <div class="resumo">
    <div class="resumo-card">
      <div class="valor"><?= $total_clientes ?></div>
      <div class="label">Clientes cadastrados</div>
    </div>
    <div class="resumo-card">
      <div class="valor" style="color:#4ade80"><?= $total_online ?></div>
      <div class="label">Online agora</div>
    </div>
    <div class="resumo-card">
      <div class="valor" style="color:#f87171"><?= $total_clientes - $total_online ?></div>
      <div class="label">Offline</div>
    </div>
  </div>

  <h2>Clientes</h2>

  <?php foreach ($dados_clientes as $c): ?>
  <div class="cliente-card">
    <div class="cliente-header">
      <div>
        <div class="cliente-nome"><?= htmlspecialchars($c['nome']) ?></div>
        <div class="cliente-slug"><?= htmlspecialchars($c['slug']) ?></div>
      </div>
      <?php if (!$c['ativo']): ?>
        <span class="badge badge-inativo"><span class="dot"></span> Inativo</span>
      <?php elseif ($c['online']): ?>
        <span class="badge badge-online"><span class="dot"></span> Online</span>
      <?php else: ?>
        <span class="badge badge-offline"><span class="dot"></span> Offline</span>
      <?php endif; ?>
    </div>

    <div class="cliente-info">
      <div class="info-item">
        <div class="label">Último ping</div>
        <div class="valor"><?= htmlspecialchars($c['ultimo_ping']) ?></div>
      </div>
      <div class="info-item">
        <div class="label">IP Local</div>
        <div class="valor"><?= htmlspecialchars($c['ip_local']) ?></div>
      </div>
      <div class="info-item">
        <div class="label">Dispositivos ligados</div>
        <div class="valor"><?= $c['total_on'] ?> / <?= $c['total_dev'] ?></div>
      </div>
      <div class="info-item">
        <div class="label">Status</div>
        <div class="valor"><?= $c['ativo'] ? 'Ativo' : 'Inativo' ?></div>
      </div>
    </div>

    <?php if (!empty($c['estados'])): ?>
    <div class="estados-grid">
      <?php foreach ($c['estados'] as $dev => $est): ?>
        <span class="estado-item <?= $est ? 'estado-on' : 'estado-off' ?>">
          <?= htmlspecialchars($dev) ?>
        </span>
      <?php endforeach; ?>
    </div>
    <?php endif; ?>

    <div class="key-box" onclick="navigator.clipboard.writeText('<?= htmlspecialchars($c['api_key']) ?>').then(()=>this.textContent='✅ Copiado!').then(()=>setTimeout(()=>this.textContent='',1500))" title="Clique para copiar">
      <?= htmlspecialchars($c['api_key']) ?>
    </div>

  </div>
  <?php endforeach; ?>

</div>

<script>
  // Auto-refresh a cada 30 segundos
  setTimeout(() => location.reload(), 30000);
</script>

</body>
</html>