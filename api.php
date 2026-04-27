<?php
// api.php - Versão Final (Com Mapa de Dispositivos e Sem Fechamento PHP)
header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json');

// --- CONFIGURAÇÃO ---
$pin_correto = "123456"; 
$db_estados = 'estados.json';
$db_agenda = 'agenda.json';

// --- MAPA DE DISPOSITIVOS ---
// Isso garante que o comando de grupo funcione mesmo com JSON vazio
$mapa_dispositivos = [
    'luzes' => ['luz_01', 'luz_02', 'luz_03', 'luz_04', 'luz_05', 'luz_06', 'luz_07'],
    'ventiladores' => ['vent_01', 'vent_02', 'vent_03', 'vent_04', 'vent_05', 'vent_06', 'vent_07', 'vent_08', 'vent_09']
];

// Inicializa arquivos se não existirem
if (!file_exists($db_estados)) file_put_contents($db_estados, '{}');
if (!file_exists($db_agenda)) file_put_contents($db_agenda, '[]');

// --- ROTA: LOGIN ---
if (isset($_POST['action']) && $_POST['action'] === 'login') {
    $pin = $_POST['pin'] ?? '';
    if ($pin === $pin_correto) {
        echo json_encode(["status" => "sucesso"]);
    } else {
        http_response_code(401);
        echo json_encode(["status" => "erro", "msg" => "PIN Incorreto"]);
    }
    exit;
}

// --- ROTA: AGENDA ---
if (isset($_GET['rota']) && $_GET['rota'] === 'agenda') {
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $jsonAgenda = file_get_contents('php://input');
        if ($jsonAgenda) {
            file_put_contents($db_agenda, $jsonAgenda);
            echo json_encode(["status" => "agenda_salva"]);
        } else {
            echo json_encode(["status" => "erro", "msg" => "JSON invalido"]);
        }
    } else {
        echo file_get_contents($db_agenda);
    }
    exit;
}

// --- ROTA: ESTADOS (Padrão) ---

// LER (GET)
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    echo file_get_contents($db_estados);
    exit;
}

// GRAVAR COMANDO (POST)
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $id = $_POST['id'] ?? null;
    $estado = $_POST['estado'] ?? null; 
    
    if ($id !== null && $estado !== null) {
        $conteudo = file_get_contents($db_estados);
        $json = json_decode($conteudo ? $conteudo : '{}', true);
        if (!$json) $json = [];
        
        // Lógica de Grupo Inteligente
        if (array_key_exists($id, $mapa_dispositivos)) {
            $lista = $mapa_dispositivos[$id];
            foreach ($lista as $devId) {
                $json[$devId] = (int)$estado;
            }
        } else {
            // Dispositivo Único
            $json[$id] = (int)$estado;
        }

        file_put_contents($db_estados, json_encode($json));
        echo json_encode(["status" => "sucesso", "estados" => $json]);
    } else {
        echo json_encode(["status" => "erro", "msg" => "Dados invalidos"]);
    }
}
// NOTA: Não feche a tag PHP aqui para evitar injeção de espaços em branco