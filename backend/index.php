<?php
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if (($_SERVER['HTTP_HOST'] ?? '') !== 'localhost:8001') { http_response_code(403); exit; }
if (str_starts_with($path, '/uploads/') && is_file(__DIR__.$path)) return false;
$app = 'http://localhost:5173';
header("Access-Control-Allow-Origin: $app");
header('Access-Control-Allow-Methods: GET,POST,PUT,DELETE');
header('Access-Control-Allow-Headers: Content-Type');
$m = $_SERVER['REQUEST_METHOD'];
if ($m === 'OPTIONS') exit;
function out($d, $c = 200) { http_response_code($c); header('Content-Type: application/json'); echo json_encode($d); exit; }
if ($m !== 'GET' && ($_SERVER['HTTP_ORIGIN'] ?? '') !== $app) out(['error'=>'Forbidden'], 403);

if ($path === '/api/upload' && $m === 'POST') {
  $f = $_FILES['photo'] ?? null;
  if (!$f || $f['error']) out(['error'=>'Upload failed. Use an image under 2 MB.'], 400);
  $ext = ['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp'][mime_content_type($f['tmp_name'])] ?? null;
  if (!$ext) out(['error'=>'Use a JPG, PNG or WebP image.'], 400);
  $name = bin2hex(random_bytes(12)).".$ext";
  move_uploaded_file($f['tmp_name'], __DIR__."/uploads/$name");
  out(['url'=>"/uploads/$name"], 201);
}
try {
  $db = new PDO('pgsql:host=localhost;port=5432;dbname=life_archive', getenv('DB_USER') ?: 'postgres', getenv('DB_PASS') ?: '',
    [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
  require __DIR__.'/features.php';
  if (!preg_match('#^/api/entries(?:/(\d+))?$#', $path, $x)) out(['error'=>'Not found'], 404);
  $id = $x[1] ?? null;
  if ($m === 'GET') {
    $rows = $db->query('SELECT * FROM entries ORDER BY entry_date DESC NULLS LAST, id DESC')->fetchAll(PDO::FETCH_ASSOC);
    foreach ($rows as &$r) { $r['data'] = json_decode($r['data']); $r['photos'] = json_decode($r['photos']); }
    out($rows);
  }
  if ($m === 'DELETE' && $id) { $db->prepare('DELETE FROM entries WHERE id=?')->execute([$id]); out(['ok'=>true]); }
  $b = json_decode(file_get_contents('php://input'), true);
  if (empty(trim($b['title'] ?? '')) || empty($b['type'])) out(['error'=>'A title is required.'], 422);
  $v = [$b['type'], trim($b['title']), ($b['entry_date'] ?? '') ?: null, json_encode((object)($b['data'] ?? [])),
        json_encode($b['photos'] ?? []), empty($b['favourite']) ? 'f' : 't'];
  if ($m === 'POST') $db->prepare('INSERT INTO entries(type,title,entry_date,data,photos,favourite) VALUES(?,?,?,?,?,?)')->execute($v);
  elseif ($m === 'PUT' && $id) $db->prepare('UPDATE entries SET type=?,title=?,entry_date=?,data=?,photos=?,favourite=? WHERE id=?')->execute([...$v, $id]);
  else out(['error'=>'Method not allowed'], 405);
  out(['ok'=>true]);
} catch (PDOException $e) { error_log($e->getMessage()); out(['error'=>'Database error. Check PostgreSQL is running.'], 500); }
