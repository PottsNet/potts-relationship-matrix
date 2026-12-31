import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const root=process.env.WT_TEST_ROOT;
assert.ok(root && root.startsWith(process.env.RUNNER_TEMP+'/'));
const base='http://127.0.0.1:8793/webtrees';
const index=base+'/index.php';
const moduleName='_potts-relationship-matrix_';
const route=(name,params={})=>index+'?'+new URLSearchParams({route:'/webtrees'+name,...params});
let chartBase;
const chart=(params={})=>{const url=new URL(chartBase);for(const [key,value] of Object.entries(params))url.searchParams.set(key,value);return url.href;};
const cli=(...args)=>execFileSync('php',[path.join(root,'index.php'),...args],{cwd:root,stdio:'inherit'});
const sql=(script,...args)=>execFileSync('python3',['-c',script,path.join(root,'data/matrix_fixture.sqlite'),...args],{encoding:'utf8'});
const fixture=[
'0 HEAD','1 SOUR MatrixFixture','1 GEDC','2 VERS 5.5.1','2 FORM LINEAGE-LINKED','1 CHAR UTF-8',
'0 @I1@ INDI','1 NAME SyntheticBrother /Example/','1 SEX M','1 BIRT','2 DATE 1 JAN 1850','1 DEAT Y','1 FAMC @F1@','1 OBJE @M2@','1 OBJE @M3@','1 OBJE @M4@',
'0 @I2@ INDI','1 NAME SyntheticSister /Example/','1 SEX F','1 BIRT','2 DATE 1 JAN 1852','1 DEAT Y','1 FAMC @F1@','1 OBJE @M2@','1 OBJE @M3@',
'0 @I3@ INDI','1 NAME SyntheticFather /Example/','1 SEX M','1 BIRT','2 DATE 1 JAN 1820','1 DEAT Y','1 FAMS @F1@',
'0 @I4@ INDI','1 NAME SyntheticMother /Example/','1 SEX F','1 BIRT','2 DATE 1 JAN 1822','1 DEAT Y','1 FAMS @F1@',
'0 @I5@ INDI','1 NAME HiddenIndividualToken /Example/','1 SEX M','1 DEAT Y','1 RESN privacy','1 OBJE @M3@',
'0 @I6@ INDI','1 NAME UnrelatedVisible /Example/','1 SEX F','1 DEAT Y',
'0 @I7@ INDI','1 NAME RestrictedLinkChild /Example/','1 SEX M','1 BIRT','2 DATE 1 JAN 1851','1 DEAT Y','1 FAMC @F2@','2 RESN confidential',
'0 @I8@ INDI','1 NAME VisibleLinkParent /Example/','1 SEX M','1 BIRT','2 DATE 1 JAN 1820','1 DEAT Y','1 FAMS @F2@','1 FAMS @F3@',
'0 @I9@ INDI','1 NAME HiddenNameToken /Example/','2 RESN confidential','1 NAME VisibleAlternate /Example/','1 SEX F','1 BIRT','2 DATE 1 JAN 1850','1 DEAT Y',
'0 @I10@ INDI','1 NAME RestrictedPhotoAssociation /Example/','1 SEX F','1 BIRT','2 DATE 1 JAN 1854','1 DEAT Y','1 FAMC @F3@','1 OBJE @M4@','2 RESN confidential',
'0 @I11@ INDI','1 NAME SyntheticThirdSibling /Example/','1 SEX F','1 BIRT','2 DATE 1 JAN 1856','1 DEAT Y','1 FAMC @F1@',
'0 @F2@ FAM','1 HUSB @I8@','1 CHIL @I7@',
'0 @F3@ FAM','1 HUSB @I8@','1 CHIL @I10@','2 RESN confidential',
'0 @F1@ FAM','1 HUSB @I3@','1 WIFE @I4@','1 CHIL @I1@','1 CHIL @I2@','1 CHIL @I11@','1 MARR','2 DATE 1 JAN 1849','2 PLAC SyntheticTown','2 _ASSO @I1@','3 RELA PublicAssociationToken','1 MARR','2 DATE 2 JAN 1849','2 PLAC HiddenEventPlaceToken','2 _ASSO @I2@','3 RELA HiddenAssociationToken','3 RESN confidential',
'0 @M1@ OBJE','1 FILE empty-synthetic-photo.jpg','2 FORM jpg','2 TITL EmptySyntheticPhoto',
'0 @M2@ OBJE','1 FILE linked-synthetic-photo.jpg','2 FORM jpg','2 TITL LinkedSyntheticPhoto',
'0 @M3@ OBJE','1 FILE mixed-synthetic-photo.jpg','2 FORM jpg','2 TITL MixedSyntheticPhoto',
'0 @M4@ OBJE','1 FILE restricted-link-synthetic-photo.jpg','2 FORM jpg','2 TITL RestrictedAssociationPhoto',
'0 TRLR',''].join('\n');
const browser=await chromium.launch({headless:true});
const context=async()=>{
 const c=await browser.newContext();
 await c.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());return c;
};
const admin=await context();let guest;const roleContexts=[];
async function openChart(page,params){
 const res=await page.goto(chart(params),{waitUntil:'domcontentloaded',timeout:90000});
 assert.ok(res?.ok(),'Chart request failed: '+res?.status()+' '+(await page.locator('body').innerText()).slice(0,700));
 await page.locator('.potts-rm-page').waitFor({state:'attached',timeout:30000});
}
try{
 const setup=await admin.request.post(index,{form:{
  step:'6',lang:'en-US',dbtype:'sqlite',dbname:'matrix_fixture',tblpfx:'wt_',baseurl:base,
  wtname:'Fixture Admin',wtuser:'matrix-fixture-admin',wtpass:'fixture-only-password-29',wtemail:'admin@example.invalid'
 },maxRedirects:0});
 assert.equal(setup.status(),302,(await setup.text()).slice(0,1000));
 assert.ok(fs.existsSync(path.join(root,'data/config.ini.php')));
 cli('tree','matrix-fixture','--create','--title=Matrix Synthetic Fixture');
 sql("import sqlite3,sys\nwith sqlite3.connect(sys.argv[1]) as db:\n ident=db.execute(\"SELECT gedcom_id FROM wt_gedcom WHERE gedcom_name='matrix-fixture'\").fetchone()[0]\n db.execute(\"UPDATE wt_gedcom SET private=0,imported=1 WHERE gedcom_id=?\",(ident,))\n db.execute(\"INSERT INTO wt_module (module_name,status) VALUES (?,?) ON CONFLICT(module_name) DO UPDATE SET status=excluded.status\",(sys.argv[2],'enabled'))\n db.execute(\"INSERT INTO wt_module_privacy (gedcom_id,interface,module_name,access_level) VALUES (?,?,?,?)\",(ident,chr(92).join(['Fisharebest','Webtrees','Module','ModuleChartInterface']),sys.argv[2],2))\n for name,value in [('SHOW_LIVING_NAMES','0'),('SHOW_PRIVATE_RELATIONSHIPS','1')]:\n  db.execute(\"INSERT INTO wt_gedcom_setting (gedcom_id,setting_name,setting_value) VALUES (?,?,?) ON CONFLICT(gedcom_id,setting_name) DO UPDATE SET setting_value=excluded.setting_value\",(ident,name,value))",moduleName);
 const rolePassword='matrix-fixture-role-password-29';
 const roleHash=execFileSync('php',['-r','echo password_hash($argv[1], PASSWORD_DEFAULT);',rolePassword],{encoding:'utf8'});
 sql(String.raw`
import sqlite3,sys
with sqlite3.connect(sys.argv[1]) as db:
    tree=db.execute("SELECT gedcom_id FROM wt_gedcom WHERE gedcom_name='matrix-fixture'").fetchone()[0]
    for name,role in [('matrix-fixture-member','access'),('matrix-fixture-editor','edit')]:
        db.execute("INSERT INTO wt_user (user_name,real_name,email,password) VALUES (?,?,?,?)",(name,name,name+'@example.invalid',sys.argv[2]))
        user=db.execute("SELECT user_id FROM wt_user WHERE user_name=?",(name,)).fetchone()[0]
        for pref in ['verified','verified_by_admin']:
            db.execute("INSERT INTO wt_user_setting (user_id,setting_name,setting_value) VALUES (?,?,?)",(user,pref,'1'))
        db.execute("INSERT INTO wt_user_gedcom_setting (user_id,gedcom_id,setting_name,setting_value) VALUES (?,?,?,?)",(user,tree,'canedit',role))
`,roleHash);
 const ged=path.join(process.env.RUNNER_TEMP,'matrix-fixture.ged');fs.writeFileSync(ged,fixture);cli('tree-import','matrix-fixture',ged);
 guest=await context();const gp=await guest.newPage();
 await gp.goto(route('/tree/matrix-fixture/individual/I1/SyntheticBrother-Example'),{waitUntil:'domcontentloaded'});
 const chartLink=gp.locator('a[href*="potts-relationship-matrix"]').filter({hasText:/Relationship Matrix/i}).first();
 await chartLink.waitFor({state:'attached',timeout:30000});
 chartBase=new URL(await chartLink.getAttribute('href'),gp.url()).href;
 console.log('Chart route discovered from webtrees menu:',chartBase);
 await openChart(gp,{p1:'I1',p2:'I2',scope:'blood',pair:'0-1'});
 assert.match(await gp.locator('.potts-rm-table').innerText(),/SyntheticBrother/);
 assert.match(await gp.locator('.potts-rm-table').innerText(),/SyntheticSister/);
 assert.match(await gp.locator('.potts-rm-table').innerText(),/sister|brother/i);
 assert.equal(await gp.locator('#potts-rm-detail').count(),1);
 await openChart(gp,{p1:'I1',p2:'I2',scope:'all',connected:'1'});
 assert.match(await gp.locator('.potts-rm-table').innerText(),/sister|brother/i);
 assert.match(await gp.content(),/PublicAssociationToken/);
 assert.doesNotMatch(await gp.content(),/HiddenAssociationToken|HiddenEventPlaceToken/);
 await openChart(gp,{p1:'I1',p2:'I2',p3:'I11',scope:'blood',multi:'nearest'});
 assert.equal(await gp.locator('#potts-rm-multi .potts-rm-multi-card').count(),5);
 assert.match(await gp.locator('#potts-rm-multi').innerText(),/SyntheticThirdSibling/);
 assert.match(await gp.locator('#potts-rm-multi').innerText(),/SyntheticFather/);
 await openChart(gp,{p1:'I1',p2:'I5',scope:'all'});
 assert.ok(!(await gp.locator('.potts-rm-page').innerText()).includes('HiddenIndividualToken'));
 await openChart(gp,{p1:'I1',p2:'I6',scope:'blood'});
 assert.match(await gp.locator('.potts-rm-table').innerText(),/UnrelatedVisible/);
 // Verify ordinary public photo links separately from media linked to a private person.
 // Stale manual parameters must not affect an explicitly selected photo.
 await openChart(gp,{media:'M2',p1:'I6',p2:'I11',scope:'all'});
 assert.doesNotMatch(await gp.locator('.potts-rm-table').innerText(),/UnrelatedVisible|SyntheticThirdSibling/);
 assert.match(await gp.locator('.potts-rm-table').innerText(),/SyntheticSister/);
 assert.ok(!(await gp.locator('body').innerText()).includes('HiddenIndividualToken'));
 assert.equal(await gp.locator('.potts-rm-photo-person').count(),2);
 await openChart(gp,{media:'M3',scope:'all'});
 assert.ok(!(await gp.locator('body').innerText()).includes('HiddenIndividualToken'));
 assert.ok(await gp.locator('.potts-rm-photo-person').count()<=2,'Private-linked media must not expose the private individual');
 // The two endpoints remain public, but both directions of the family link
 // must respect the viewer's actual fact access, including in connected mode.
 for(const child of ['I7','I10']){
  for(const scope of ['blood','all']){
   await openChart(gp,{p1:child,p2:'I8',scope,connected:'1'});
   const table=await gp.locator('.potts-rm-table').innerText();
   assert.match(table,/VisibleLinkParent/);
   assert.match(table,/No relationship found/i);
   assert.doesNotMatch(table,/\b(?:father|daughter|son)\b/i);
   await gp.locator('#potts-rm-connected').getByText(/No visible family connection was found/).waitFor({state:'attached'});
  }
 }
 await openChart(gp,{p1:'I1',p2:'I9',scope:'all'});
 assert.doesNotMatch(await gp.content(),/HiddenNameToken/);
 await openChart(gp,{media:'M4',p1:'I1',p2:'I2',scope:'all',connected:'1'});
 assert.equal(await gp.locator('.potts-rm-table').count(),0);
 assert.doesNotMatch(await gp.locator('.potts-rm-page').innerText(),/RestrictedPhotoAssociation/);
 assert.ok(await gp.locator('.potts-rm-photo-person').count()<=1);
 for(const username of ['matrix-fixture-member','matrix-fixture-editor']){
  const ctx=await context();roleContexts.push(ctx);const rp=await ctx.newPage();
  await rp.goto(route('/login'));
  await rp.locator('input[name=username]').fill(username);
  await rp.locator('input[name=password]').fill(rolePassword);
  await rp.locator('form').filter({has:rp.locator('input[name=password]')}).locator('button[type=submit]').first().click();
  await rp.locator('input[name=password]').waitFor({state:'detached'});
  await openChart(rp,{p1:'I1',p2:'I2',scope:'all',connected:'1'});
  assert.match(await rp.locator('.potts-rm-table').innerText(),/sister|brother/i);
  assert.match(await rp.content(),/PublicAssociationToken/);
  assert.doesNotMatch(await rp.content(),/HiddenAssociationToken|HiddenEventPlaceToken/);
  await openChart(rp,{p1:'I1',p2:'I5',scope:'all'});
  assert.match(await rp.locator('.potts-rm-table').innerText(),/HiddenIndividualToken/);
  for(const child of ['I7','I10']){
   await openChart(rp,{p1:child,p2:'I8',scope:'all',connected:'1'});
   assert.match(await rp.locator('.potts-rm-table').innerText(),/No relationship found/i);
  }
  await openChart(rp,{p1:'I1',p2:'I9',scope:'all'});
  assert.doesNotMatch(await rp.content(),/HiddenNameToken/);
  await openChart(rp,{media:'M4',scope:'all'});
  assert.doesNotMatch(await rp.content(),/RestrictedPhotoAssociation/);
  assert.ok(await rp.locator('.potts-rm-photo-person').count()<=1);
 }
 const ap=await admin.newPage();
 await ap.goto(route('/login'));
 if(await ap.locator('input[name=password]').count()){
  await ap.locator('input[name=username]').fill('matrix-fixture-admin');
  await ap.locator('input[name=password]').fill('fixture-only-password-29');
  await ap.locator('form').filter({has:ap.locator('input[name=password]')}).locator('button[type=submit]').first().click();
 }
 await openChart(ap,{p1:'I1',p2:'I2',scope:'all',connected:'1'});
 assert.match(await ap.content(),/PublicAssociationToken/);
 assert.match(await ap.content(),/HiddenAssociationToken/);
 assert.match(await ap.content(),/HiddenEventPlaceToken/);
 for(const [media,warning] of [
  ['M1',/No visible individuals are explicitly linked/],
  ['M999',/The selected media record could not be found or is not visible/]
 ]){
  await openChart(ap,{media,p1:'I1',p2:'I2',scope:'all',multi:'nearest',connected:'1',pair:'0-1'});
  await ap.locator('.potts-rm-photo-panel').getByText(warning).waitFor({state:'visible'});
  assert.equal(await ap.locator('.potts-rm-photo-person').count(),0);
  assert.equal(await ap.locator('.potts-rm-table').count(),0);
  assert.equal(await ap.locator('#potts-rm-detail, #potts-rm-multi, #potts-rm-connected').count(),0);
  await ap.locator('.potts-rm-photo-panel').getByRole('link',{name:'Clear photo'}).waitFor({state:'visible'});
 }
 await openChart(ap,{p1:'I1',p2:'I2',scope:'all'});
 assert.match(await ap.locator('.potts-rm-table').innerText(),/SyntheticSister/);
 await openChart(ap,{media:'M3',scope:'all'});
 assert.equal(await ap.locator('.potts-rm-photo-person').count(),3);
 assert.match(await ap.locator('body').innerText(),/HiddenIndividualToken/);
 for(const child of ['I7','I10']){
  for(const scope of ['blood','all']){
   await openChart(ap,{p1:child,p2:'I8',scope,connected:'1'});
   assert.match(await ap.locator('.potts-rm-table').innerText(),/\b(?:father|daughter|son|parent|child)\b/i);
   await ap.locator('#potts-rm-connected .potts-rm-connected-chip').first().waitFor({state:'attached'});
   assert.doesNotMatch(await ap.locator('.potts-rm-table').innerText(),/No relationship found/i);
  }
 }
 await openChart(ap,{p1:'I1',p2:'I9',scope:'all'});
 assert.match(await ap.locator('.potts-rm-table').innerText(),/HiddenNameToken/);
 await openChart(ap,{media:'M4',scope:'all'});
 assert.equal(await ap.locator('.potts-rm-photo-person').count(),2);
 assert.match(await ap.locator('.potts-rm-page').innerText(),/RestrictedPhotoAssociation/);
 console.log('PASS real webtrees matrix, pair chart, linked photo, empty photo, restricted names, reciprocal relationship links and guest/member/editor/admin access, shared ancestry and historical associations');
}finally{for(const ctx of roleContexts)await ctx.close();await guest?.close();await admin.close();await browser.close();}
