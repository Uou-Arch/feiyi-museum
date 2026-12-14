# 非遗数字馆 · 接口冒烟测试（PowerShell 7）
# 用法：先 npm run dev 启动服务，再在本目录执行  pwsh scripts/smoke-test.ps1
param(
  [string]$Base = "http://127.0.0.1:3000/api/v1"
)

$ErrorActionPreference = "Continue"
$script:fail = 0

function Call($method, $path, $body, $token) {
  $headers = @{}
  if ($token) { $headers["Authorization"] = "Bearer $token" }
  $args = @{ Uri = "$Base$path"; Method = $method; Headers = $headers; UseBasicParsing = $true; TimeoutSec = 15 }
  if ($body -ne $null) {
    $args["Body"] = ($body | ConvertTo-Json -Compress)
    $args["ContentType"] = "application/json; charset=utf-8"
  }
  try {
    $r = Invoke-WebRequest @args
    return @{ status = [int]$r.StatusCode; body = ($r.Content | ConvertFrom-Json) }
  } catch {
    $code = 0
    try { $code = [int]$_.Exception.Response.StatusCode } catch {}
    $json = $null
    try { $json = $_.ErrorDetails.Message | ConvertFrom-Json } catch {}
    return @{ status = $code; body = $json }
  }
}

function Check($name, $cond, $detail) {
  if ($cond) { Write-Output ("[PASS] " + $name) }
  else { Write-Output ("[FAIL] " + $name + "  -> " + $detail); $script:fail++ }
}

# 1 登录（令牌缓存，避免反复调用触发登录限流 5 次/分）
$cachePath = Join-Path $PSScriptRoot ".tokens.json"
$cache = @{}
if (Test-Path $cachePath) {
  try { $cache = Get-Content $cachePath -Raw | ConvertFrom-Json -AsHashtable } catch { $cache = @{} }
}

function Get-Token($userName, $password, $key) {
  $cached = $cache[$key]
  if ($cached) {
    $me = Call "GET" "/auth/me" $null $cached
    if ($me.body.code -eq 0 -and $me.body.data.username -eq $userName) { return $cached }
  }
  $r = Call "POST" "/auth/login" @{ username = $userName; password = $password } $null
  if ($r.body.code -eq 0) {
    $cache[$key] = $r.body.data.token
    $cache | ConvertTo-Json -Compress | Set-Content -LiteralPath $cachePath -Encoding UTF8
    return $r.body.data.token
  }
  return $null
}

$adminToken = Get-Token "admin" "Admin@2026" "admin"
Check "管理员登录返回 code=0" ($adminToken -ne $null) "登录失败，可能触发限流，等 1 分钟重试"

$userToken = Get-Token "demo" "Demo@2026" "demo"
Check "普通用户登录" ($userToken -ne $null) "登录失败"

# 2 错误密码
$bad = Call "POST" "/auth/login" @{ username = "admin"; password = "wrong-pass1" } $null
Check "密码错误返回 1005" ($bad.body.code -eq 1005) ($bad.status.ToString() + " " + $bad.body.code)

# 3 列表与分页上限
$list = Call "GET" "/heritage-items?pageSize=999" $null $null
Check "列表返回 5 条种子数据" ($list.body.data.total -eq 5) ("total=" + $list.body.data.total)
Check "pageSize 上限截断为 50" ($list.body.data.pageSize -eq 50) ("pageSize=" + $list.body.data.pageSize)

# 4 参数化查询（注入串应查不到数据）
$inj = Call "GET" ("/heritage-items?keyword=" + [uri]::EscapeDataString("' OR 1=1 --")) $null $null
Check "注入串返回空列表" ($inj.body.data.total -eq 0) ("total=" + $inj.body.data.total + " list=" + $inj.body.data.list.Count)

# 5 详情 / 时间轴 / 素材
$detail = Call "GET" "/heritage-items/1" $null $null
Check "详情返回项目名" ($detail.body.data.title -eq "龙舞（醉龙）") $detail.body.data.title
$tl = Call "GET" "/heritage-items/1/timeline" $null $null
Check "时间轴 6 个节点" ($tl.body.data.list.Count -eq 6) ("count=" + $tl.body.data.list.Count)
$media = Call "GET" "/heritage-items/1/media" $null $null
Check "素材含 AI 标识" (($media.body.data.list | Where-Object { $_.aiLabel -eq "AI 生成" }).Count -gt 0) ("count=" + $media.body.data.list.Count)

# 6 鉴权：无令牌 / 普通用户
$noAuth = Call "GET" "/admin/heritage-items" $null $null
Check "无令牌访问后台 401/1002" ($noAuth.status -eq 401 -and $noAuth.body.code -eq 1002) ($noAuth.status.ToString() + " " + $noAuth.body.code)
$forbid = Call "GET" "/admin/heritage-items" $null $userToken
Check "普通用户访问后台 403/1004" ($forbid.status -eq 403 -and $forbid.body.code -eq 1004) ($forbid.status.ToString() + " " + $forbid.body.code)

# 7 收藏幂等（可重复执行：只校验两次调用后计数一致，第二次不产生变更）
$f1 = Call "POST" "/heritage-items/1/favorite" $null $userToken
$f2 = Call "POST" "/heritage-items/1/favorite" $null $userToken
Check "重复收藏不重复计数" ($f1.body.data.favoriteCount -eq $f2.body.data.favoriteCount -and $f2.body.data.changed -eq $false -and $f2.body.data.active -eq $true) ("count=" + $f1.body.data.favoriteCount + "/" + $f2.body.data.favoriteCount + " changed=" + $f2.body.data.changed)

# 8 评论先审后发（与历史数据比较，不假设初始为 0）
$beforeCount = (Call "GET" "/heritage-items/1/comments" $null $null).body.data.list.Count
$c = Call "POST" "/heritage-items/1/comments" @{ content = "时间轴做得很清楚，孩子看懂了。" } $userToken
Check "提交评论进入待审" ($c.body.code -eq 0 -and $c.body.data.status -eq 0) $c.body.message
$before = Call "GET" "/heritage-items/1/comments" $null $null
Check "待审评论前台不可见" ($before.body.data.list.Count -eq $beforeCount) ("count=" + $before.body.data.list.Count + " before=" + $beforeCount)

$rejectNoRemark = Call "PATCH" ("/admin/comments/" + $c.body.data.id + "/audit") @{ status = 2 } $adminToken
Check "驳回不填原因 6004" ($rejectNoRemark.body.code -eq 6004) $rejectNoRemark.body.code
$pass = Call "PATCH" ("/admin/comments/" + $c.body.data.id + "/audit") @{ status = 1; remark = "内容正常" } $adminToken
Check "审核通过" ($pass.body.code -eq 0) $pass.body.message
$after = Call "GET" "/heritage-items/1/comments" $null $null
Check "通过后前台可见" ($after.body.data.list.Count -eq $beforeCount + 1) ("count=" + $after.body.data.list.Count + " expect=" + ($beforeCount + 1))
$again = Call "PATCH" ("/admin/comments/" + $c.body.data.id + "/audit") @{ status = 1; remark = "重复" } $adminToken
Check "重复审核 6003" ($again.body.code -eq 6003) $again.body.code

# 9 浏览记录（同日重复访问不重复计数）
$v1 = Call "POST" "/heritage-items/2/view" $null $userToken
$v2 = Call "POST" "/heritage-items/2/view" $null $userToken
Check "同日同项目只计一次" ($v2.body.data.counted -eq $false) ("v1=" + $v1.body.data.counted + " v2=" + $v2.body.data.counted)
$recent = Call "GET" "/me/recent-views" $null $userToken
Check "最近浏览有记录" ($recent.body.data.list.Count -ge 1) ("count=" + $recent.body.data.list.Count)

# 10 统计与日志
$ov = Call "GET" "/admin/stats/overview" $null $adminToken
Check "统计总览可用" ($ov.body.code -eq 0 -and $ov.body.data.items.total -eq 5) ($ov.body.data.items.total)
$logs = Call "GET" "/admin/audit-logs" $null $adminToken
Check "管理员审核动作已留痕" ($logs.body.data.total -ge 1) ("total=" + $logs.body.data.total)

# 11 静态素材
try {
  $img = Invoke-WebRequest "http://127.0.0.1:3000/uploads/heritage/H001/%E5%B0%81%E9%9D%A2.jpg" -UseBasicParsing -TimeoutSec 10
  Check "封面静态资源可访问" ($img.StatusCode -eq 200) $img.StatusCode
} catch { Check "封面静态资源可访问" $false $_.Exception.Message }

Write-Output ""
Write-Output ("失败项：" + $script:fail)
exit $script:fail
