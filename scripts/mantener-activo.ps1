# Consulta Kipu (Supabase) una vez al día para que el proyecto gratuito no se pause por inactividad (se pausa tras 7 días).
# Lo ejecuta la tarea "Kipu - mantener Supabase activo" del Programador de tareas (diaria 8 p. m.).
# Lee la tabla pública de monedas (el login ya no sirve: pide captcha). Registro: %LOCALAPPDATA%\kipu\mantener-activo.log

$registro = Join-Path $env:LOCALAPPDATA 'kipu\mantener-activo.log'
New-Item -ItemType Directory -Force (Split-Path $registro) | Out-Null
$hora = Get-Date -Format 'yyyy-MM-dd HH:mm'

try {
  $r = Invoke-RestMethod 'https://fhiikgzkbvecmixbcbnd.supabase.co/rest/v1/moneda?select=codigo' -TimeoutSec 60 `
    -Headers @{ apikey = 'sb_publishable_YcBZewkmTxwKqumvg0mLqQ_yeMwv9FB' }
  Add-Content $registro "$hora  OK: base activa (monedas: $(($r | ForEach-Object codigo) -join ', '))"
} catch {
  # Si el proyecto ya estaba pausado, hay que restaurarlo desde el panel de Supabase (Restore project)
  Add-Content $registro "$hora  ERROR: $($_.Exception.Message)"
}
