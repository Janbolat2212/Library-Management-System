package kz.library.web;

import com.google.gson.*;
import com.sun.net.httpserver.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.sql.*;
import java.time.*;
import java.util.*;

/** Local HTTP adapter. Demo roles are not authentication; the gateway binds only to loopback. */
public final class WebServer {
    private final Connection db;
    private final Path backupDir;
    private final String token;
    private final Gson gson = new GsonBuilder().disableHtmlEscaping().create();
    public WebServer(Path file, String token) throws Exception {
        Files.createDirectories(file.toAbsolutePath().getParent());
        backupDir=file.toAbsolutePath().getParent().resolve("backups");
        Files.createDirectories(backupDir);
        this.token=token;
        db=DriverManager.getConnection("jdbc:sqlite:"+file.toAbsolutePath());
        try(Statement s=db.createStatement()) {
            s.execute("PRAGMA foreign_keys=ON");s.execute("PRAGMA busy_timeout=5000");
            s.execute("CREATE TABLE IF NOT EXISTS meta(id INTEGER PRIMARY KEY CHECK(id=1), version INTEGER NOT NULL)");
            s.execute("CREATE TABLE IF NOT EXISTS books(id TEXT PRIMARY KEY, payload TEXT NOT NULL)");
            s.execute("CREATE TABLE IF NOT EXISTS readers(id TEXT PRIMARY KEY, payload TEXT NOT NULL)");
            s.execute("CREATE TABLE IF NOT EXISTS loans(id TEXT PRIMARY KEY, book_id TEXT NOT NULL REFERENCES books(id), reader_id TEXT NOT NULL REFERENCES readers(id), active INTEGER NOT NULL, payload TEXT NOT NULL)");
            s.execute("CREATE UNIQUE INDEX IF NOT EXISTS one_active_loan ON loans(book_id) WHERE active=1");
            s.execute("CREATE TABLE IF NOT EXISTS ratings(book_id TEXT REFERENCES books(id), reader_id TEXT REFERENCES readers(id), value INTEGER NOT NULL CHECK(value BETWEEN 1 AND 5), PRIMARY KEY(book_id,reader_id))");
            s.execute("CREATE TABLE IF NOT EXISTS requests(id TEXT PRIMARY KEY, book_id TEXT NOT NULL REFERENCES books(id), reader_id TEXT NOT NULL REFERENCES readers(id), pending INTEGER NOT NULL, payload TEXT NOT NULL)");
            s.execute("CREATE UNIQUE INDEX IF NOT EXISTS one_pending_request ON requests(book_id,reader_id) WHERE pending=1");
            s.execute("CREATE TABLE IF NOT EXISTS preferences(id TEXT PRIMARY KEY, payload TEXT NOT NULL)");
        }
    }
    private long version() throws SQLException {try(var s=db.createStatement();var r=s.executeQuery("SELECT version FROM meta WHERE id=1")){return r.next()?r.getLong(1):-1;}}
    private JsonArray rows(String table) throws SQLException {
        JsonArray a=new JsonArray();try(var s=db.createStatement();var r=s.executeQuery("SELECT payload FROM "+table+" ORDER BY rowid")){while(r.next())a.add(JsonParser.parseString(r.getString(1)));}return a;
    }
    private JsonObject state() throws SQLException {
        JsonObject o=new JsonObject();o.add("books",rows("books"));o.add("readers",rows("readers"));o.add("loans",rows("loans"));JsonObject ratings=new JsonObject();
        try(var s=db.createStatement();var r=s.executeQuery("SELECT * FROM ratings")){while(r.next()){String id=r.getString("book_id");if(!ratings.has(id))ratings.add(id,new JsonObject());ratings.getAsJsonObject(id).addProperty(r.getString("reader_id"),r.getInt("value"));}}
        o.add("ratings",ratings);o.add("requests",rows("requests"));JsonObject preferences=new JsonObject();
        try(var statement=db.createStatement();var result=statement.executeQuery("SELECT * FROM preferences")){while(result.next())preferences.add(result.getString("id"),JsonParser.parseString(result.getString("payload")));}
        o.add("preferences",preferences);return o;
    }
    private JsonObject response() throws SQLException {JsonObject o=new JsonObject();o.addProperty("initialized",version()>=0);o.addProperty("version",version());o.add("state",state());return o;}
    private static String text(JsonObject o,String key){return o.has(key)&&!o.get(key).isJsonNull()?o.get(key).getAsString():"";}
    private static int integer(JsonObject o,String key){String v=text(o,key);require(v.matches("[0-9]{1,6}"),"Бүтін сан енгізіңіз.");return Integer.parseInt(v);}
    private static void require(boolean ok,String message){if(!ok)throw new IllegalArgumentException(message);}
    private static JsonObject find(JsonArray list,String id){for(var e:list){JsonObject o=e.getAsJsonObject();if(text(o,"id").equals(id))return o;}throw new IllegalArgumentException("Жазба табылмады: "+id);}
    private static JsonObject active(JsonObject state,String id){for(var e:state.getAsJsonArray("loans")){var l=e.getAsJsonObject();if(text(l,"bookId").equals(id)&&text(l,"returnDate").isEmpty())return l;}return null;}
    private static String id(){return UUID.randomUUID().toString();}
    private static void date(String value){try{LocalDate.parse(value);}catch(DateTimeException e){throw new IllegalArgumentException("Күн пішімі дұрыс емес.");}}
    private static void validate(JsonObject state){
        if(!state.has("preferences"))state.add("preferences",new JsonObject());
        if(!state.has("requests"))state.add("requests",new JsonArray());
        require(state.has("books")&&state.has("readers")&&state.has("loans"),"Деректер пішімі дұрыс емес.");
        require(state.getAsJsonArray("readers").size()>0,"Оқырман қажет.");
        for(var e:state.getAsJsonArray("books")){var b=e.getAsJsonObject();require(!text(b,"id").isBlank()&&!text(b,"title").isBlank()&&text(b,"title").length()<=100,"Кітап атауын тексеріңіз.");}
        for(var e:state.getAsJsonArray("readers")){var r=e.getAsJsonObject();require(!text(r,"id").isBlank()&&!text(r,"name").isBlank(),"Оқырманды тексеріңіз.");}
        for(var e:state.getAsJsonArray("loans")){var l=e.getAsJsonObject();date(text(l,"issueDate"));date(text(l,"dueDate"));require(text(l,"dueDate").compareTo(text(l,"issueDate"))>=0,"Қайтару мерзімі қате.");if(!text(l,"returnDate").isEmpty()){date(text(l,"returnDate"));require(text(l,"returnDate").compareTo(text(l,"issueDate"))>=0,"Қайтару күні қате.");}}
        for(var e:state.getAsJsonArray("requests")){
            var r=e.getAsJsonObject();require(!text(r,"id").isBlank(),"Өтінім нөмірі қажет.");
            find(state.getAsJsonArray("books"),text(r,"bookId"));find(state.getAsJsonArray("readers"),text(r,"readerId"));
            require(List.of("pickup","waitlist").contains(text(r,"kind"))&&List.of("pending","fulfilled","rejected","cancelled").contains(text(r,"status")),"Өтінім күйі қате.");
            Instant.parse(text(r,"createdAt"));date(text(r,"expectedResponseDate"));
            require(text(r,"comment").length()<=500&&text(r,"resolution").length()<=500,"Пікір тым ұзын.");
            if(r.has("loanDays"))loanDays(r);
        }
        for(var entry:state.getAsJsonObject("preferences").entrySet()){
            if(!entry.getKey().equals("librarian")){require(entry.getKey().startsWith("reader:"),"Профиль қате.");find(state.getAsJsonArray("readers"),entry.getKey().substring(7));}
            validatePreference(entry.getValue().getAsJsonObject());
        }
    }
    private static void validatePreference(JsonObject p){require(List.of("light","dark").contains(text(p,"theme")),"Тақырып қате.");require(List.of("mori","moon","sakura","sage","amber","cosmos").contains(text(p,"avatar")),"Аватар қате.");}
    private void persist(JsonObject state,long next) throws Exception {
        validate(state);db.setAutoCommit(false);
        try {
            try(var s=db.createStatement()){for(String t:List.of("preferences","requests","ratings","loans","books","readers","meta"))s.executeUpdate("DELETE FROM "+t);}
            for(String t:List.of("books","readers"))try(var p=db.prepareStatement("INSERT INTO "+t+" VALUES(?,?)")){for(var e:state.getAsJsonArray(t)){var o=e.getAsJsonObject();p.setString(1,text(o,"id"));p.setString(2,gson.toJson(o));p.executeUpdate();}}
            try(var p=db.prepareStatement("INSERT INTO loans VALUES(?,?,?,?,?)")){for(var e:state.getAsJsonArray("loans")){var l=e.getAsJsonObject();p.setString(1,text(l,"id"));p.setString(2,text(l,"bookId"));p.setString(3,text(l,"readerId"));p.setInt(4,text(l,"returnDate").isEmpty()?1:0);p.setString(5,gson.toJson(l));p.executeUpdate();}}
            if(state.has("ratings"))try(var p=db.prepareStatement("INSERT INTO ratings VALUES(?,?,?)")){for(var book:state.getAsJsonObject("ratings").entrySet())for(var reader:book.getValue().getAsJsonObject().entrySet()){p.setString(1,book.getKey());p.setString(2,reader.getKey());p.setInt(3,reader.getValue().getAsInt());p.executeUpdate();}}
            try(var p=db.prepareStatement("INSERT INTO requests VALUES(?,?,?,?,?)")){for(var e:state.getAsJsonArray("requests")){var r=e.getAsJsonObject();p.setString(1,text(r,"id"));p.setString(2,text(r,"bookId"));p.setString(3,text(r,"readerId"));p.setInt(4,text(r,"status").equals("pending")?1:0);p.setString(5,gson.toJson(r));p.executeUpdate();}}
            try(var p=db.prepareStatement("INSERT INTO preferences VALUES(?,?)")){for(var entry:state.getAsJsonObject("preferences").entrySet()){p.setString(1,entry.getKey());p.setString(2,gson.toJson(entry.getValue()));p.executeUpdate();}}
            try(var p=db.prepareStatement("INSERT INTO meta VALUES(1,?)")){p.setLong(1,next);p.executeUpdate();}db.commit();
        } catch(Exception e){db.rollback();throw e;} finally {db.setAutoCommit(true);}
    }
    private JsonObject backup(JsonObject state){var o=new JsonObject();o.addProperty("format","mangamori-backup-v1");o.addProperty("createdAt",Instant.now().toString());o.add("state",state);return o;}
    private void archive(String label,JsonObject state) throws Exception {Files.writeString(backupDir.resolve(label+"-"+System.currentTimeMillis()+"-"+id()+".json"),gson.toJson(backup(state)),StandardCharsets.UTF_8,StandardOpenOption.CREATE_NEW);}
    private static void librarian(JsonObject body){require(text(body,"role").equals("librarian"),"Кітапханашы режимі қажет.");}
    private static JsonObject firstRequest(JsonObject s,String bookId){for(var e:s.getAsJsonArray("requests")){var r=e.getAsJsonObject();if(text(r,"bookId").equals(bookId)&&text(r,"status").equals("pending"))return r;}return null;}
    private static void finishRequest(JsonObject r,String status,String resolution){r.addProperty("status",status);r.addProperty("resolution",resolution);r.addProperty("resolvedAt",Instant.now().toString());}
    private static int loanDays(JsonObject body){int days=integer(body,"loanDays");require(days>=1&&days<=10,"Оқырман 1–10 күн аралығындағы мерзімді таңдауы керек.");return days;}
    private static void issue(JsonObject s,String bid,String rid,String due){
        var b=find(s.getAsJsonArray("books"),bid);find(s.getAsJsonArray("readers"),rid);
        require(!b.has("deleted")||!b.get("deleted").getAsBoolean(),"Кітап жойылған.");require(active(s,bid)==null,"Бұл кітап қазір берілген.");
        var first=firstRequest(s,bid);require(first==null||text(first,"readerId").equals(rid),"Алдымен кезектегі бірінші оқырманға беріңіз.");
        if(first!=null)due=LocalDate.now().plusDays(loanDays(first)).toString();
        String today=LocalDate.now().toString();date(due);require(due.compareTo(today)>=0,"Қайтару күні бүгіннен ерте болмауы керек.");
        var l=new JsonObject();l.addProperty("id",id());l.addProperty("bookId",bid);l.addProperty("bookTitle",text(b,"title"));l.addProperty("readerId",rid);l.addProperty("issueDate",today);l.addProperty("dueDate",due);l.add("returnDate",JsonNull.INSTANCE);s.getAsJsonArray("loans").add(l);
        if(first!=null){finishRequest(first,"fulfilled","Кітап берілді.");first.addProperty("loanId",text(l,"id"));}
    }
    public synchronized JsonObject execute(String method,String path,JsonObject body) throws Exception {
        if(method.equals("GET")&&path.equals("/state"))return response();
        if(method.equals("GET")&&path.equals("/backup"))return backup(state());
        if(path.equals("/import")&&method.equals("POST")){
            if(version()<0){var incoming=body.getAsJsonObject("state");validate(incoming);archive("browser-before-import",incoming);persist(incoming,0);}return response();
        }
        require(version()>=0,"Алдымен каталогты жүктеңіз.");
        if(!body.has("version")||body.get("version").getAsLong()!=version())throw new ConcurrentModificationException("Деректер басқа терезеде өзгерді. Тізім жаңартылды; әрекетті қайталаңыз.");
        JsonObject s=state();var books=s.getAsJsonArray("books");var readers=s.getAsJsonArray("readers");var loans=s.getAsJsonArray("loans");String today=LocalDate.now().toString();
        if(path.equals("/preferences")&&method.equals("PUT")){
            String key;
            if(text(body,"role").equals("reader")){String rid=text(body,"readerId");find(readers,rid);key="reader:"+rid;}else{librarian(body);key="librarian";}
            var settings=body.getAsJsonObject("settings");require(settings!=null,"Баптаулар қажет.");validatePreference(settings);
            var cleaned=new JsonObject();cleaned.addProperty("theme",text(settings,"theme"));cleaned.addProperty("avatar",text(settings,"avatar"));s.getAsJsonObject("preferences").add(key,cleaned);
        }
        else if(path.equals("/restore")&&method.equals("POST")){librarian(body);var incoming=body.getAsJsonObject("backup");require(text(incoming,"format").equals("mangamori-backup-v1"),"Көшірме пішімі дұрыс емес.");validate(incoming.getAsJsonObject("state"));archive("before-restore",s);s=incoming.getAsJsonObject("state");}
        else if((path.equals("/books")&&method.equals("POST"))||(path.startsWith("/books/")&&method.equals("PUT"))){
            librarian(body);var in=body.getAsJsonObject("book");String title=text(in,"title").trim(),author=text(in,"author").trim(),type=text(in,"type");int volume=integer(in,"volume");
            require(!title.isEmpty()&&title.length()<=100&&author.length()<=100&&volume>=1&&volume<=999&&List.of("Манга","Манхва","Маньхуа","Ранобэ").contains(type),"Кітап деректерін тексеріңіз.");
            JsonObject b;if(method.equals("PUT")){b=find(books,path.substring(7));require(!b.has("deleted")||!b.get("deleted").getAsBoolean(),"Кітап жойылған.");}else{b=new JsonObject();b.addProperty("id",id());books.add(b);}
            b.addProperty("title",title);b.addProperty("author",author);b.addProperty("type",type);b.addProperty("volume",volume);b.addProperty("description",text(in,"description").substring(0,Math.min(text(in,"description").length(),1500)));
            JsonArray genres=new JsonArray();var raw=in.get("genres");List<String> list=new ArrayList<>();if(raw!=null&&raw.isJsonArray())raw.getAsJsonArray().forEach(g->list.add(g.getAsString()));else if(raw!=null)list.addAll(Arrays.asList(raw.getAsString().split(",")));list.stream().map(String::trim).filter(g->!g.isEmpty()).distinct().limit(4).forEach(g->genres.add(g.substring(0,Math.min(40,g.length()))));b.add("genres",genres);
        }
        else if(path.startsWith("/books/")&&method.equals("DELETE")){librarian(body);String bid=path.substring(7);require(active(s,bid)==null,"Берілген кітапты алдымен қайтарыңыз.");require(firstRequest(s,bid)==null,"Алдымен кітапқа түскен өтінімдерді қараңыз.");find(books,bid).addProperty("deleted",true);}
        else if(path.equals("/readers")&&method.equals("POST")){librarian(body);String name=text(body,"name").trim();require(!name.isEmpty()&&name.length()<=100,"Оқырман атын енгізіңіз.");var r=new JsonObject();r.addProperty("id",id());r.addProperty("name",name);r.addProperty("card","MM-"+String.format("%03d",readers.size()+1));readers.add(r);}
        else if(path.equals("/loans")&&method.equals("POST")){librarian(body);issue(s,text(body,"bookId"),text(body,"readerId"),text(body,"dueDate"));}
        else if(path.equals("/requests")&&method.equals("POST")){
            require(text(body,"role").equals("reader"),"Оқырман режимі қажет.");String bid=text(body,"bookId"),rid=text(body,"readerId");
            var b=find(books,bid);find(readers,rid);require(!b.has("deleted")||!b.get("deleted").getAsBoolean(),"Кітап жойылған.");
            var loan=active(s,bid);require(loan==null||!text(loan,"readerId").equals(rid),"Бұл кітап қазір сіздің қолыңызда.");
            for(var e:s.getAsJsonArray("requests")){var r=e.getAsJsonObject();require(!(text(r,"bookId").equals(bid)&&text(r,"readerId").equals(rid)&&text(r,"status").equals("pending")),"Бұл кітап бойынша белсенді таңдауыңыз бар.");}
            int days=loanDays(body);String comment=text(body,"comment").trim(),source=text(body,"source");require(comment.length()<=500,"Пікір 500 таңбадан аспауы керек.");require(List.of("ai","catalog").contains(source),"Дереккөз қате.");
            var r=new JsonObject();r.addProperty("id",id());r.addProperty("bookId",bid);r.addProperty("readerId",rid);r.addProperty("loanDays",days);r.addProperty("kind",loan==null&&firstRequest(s,bid)==null?"pickup":"waitlist");r.addProperty("status","pending");r.addProperty("createdAt",Instant.now().toString());r.addProperty("expectedResponseDate",LocalDate.now().plusDays(1).toString());r.addProperty("source",source);r.addProperty("comment",comment);s.getAsJsonArray("requests").add(r);
        }
        else if(path.startsWith("/requests/")&&method.equals("PUT")){
            var r=find(s.getAsJsonArray("requests"),path.substring(10));require(text(body,"role").equals("reader")&&text(r,"readerId").equals(text(body,"readerId")),"Мерзімді тек оқырман таңдайды.");require(text(r,"status").equals("pending"),"Бұл өтінім қаралған.");r.addProperty("loanDays",loanDays(body));
        }
        else if(path.startsWith("/requests/")&&path.endsWith("/cancel")&&method.equals("POST")){
            var r=find(s.getAsJsonArray("requests"),path.substring(10,path.length()-7));require(text(body,"role").equals("reader")&&text(r,"readerId").equals(text(body,"readerId")),"Тек өз таңдауыңыздан бас тарта аласыз.");require(text(r,"status").equals("pending"),"Бұл өтінім қаралған.");finishRequest(r,"cancelled","Оқырман бас тартты.");
        }
        else if(path.startsWith("/requests/")&&path.endsWith("/process")&&method.equals("POST")){
            librarian(body);var r=find(s.getAsJsonArray("requests"),path.substring(10,path.length()-8));require(text(r,"status").equals("pending"),"Бұл өтінім қаралған.");
            if(text(body,"action").equals("issue"))issue(s,text(r,"bookId"),text(r,"readerId"),text(body,"dueDate"));
            else {require(text(body,"action").equals("reject"),"Әрекет қате.");String note=text(body,"resolution").trim();require(!note.isEmpty()&&note.length()<=500,"Себебін жазыңыз (500 таңбаға дейін).");finishRequest(r,"rejected",note);}
        }
        else if(path.startsWith("/loans/")&&path.endsWith("/return")&&method.equals("POST")){librarian(body);var l=find(loans,path.substring(7,path.length()-7));require(text(l,"returnDate").isEmpty(),"Кітап бұрын қайтарылған.");l.addProperty("returnDate",today);}
        else if(path.equals("/ratings")&&method.equals("POST")){String bid=text(body,"bookId"),rid=text(body,"readerId");find(books,bid);find(readers,rid);require(text(body,"role").equals("reader"),"Оқырман режимі қажет.");int value=integer(body,"value");require(value>=1&&value<=5,"Баға 1–5 болуы керек.");var ratings=s.getAsJsonObject("ratings");if(!ratings.has(bid))ratings.add(bid,new JsonObject());ratings.getAsJsonObject(bid).addProperty(rid,value);}
        else throw new IllegalArgumentException("API бағыты табылмады.");
        persist(s,version()+1);return response();
    }
    private void handle(HttpExchange x) throws java.io.IOException {
        int status=200;JsonObject output;
        try {
            if(!Objects.equals(token,x.getRequestHeaders().getFirst("X-Mori-Token"))){x.sendResponseHeaders(403,-1);return;}
            byte[] bytes=x.getRequestBody().readNBytes(1048577);require(bytes.length<=1048576,"Сұрау тым үлкен.");
            var body=bytes.length==0?new JsonObject():JsonParser.parseString(new String(bytes,StandardCharsets.UTF_8)).getAsJsonObject();
            output=execute(x.getRequestMethod(),x.getRequestURI().getPath().substring("/api/library".length()),body);
        } catch(Exception e){status=e instanceof ConcurrentModificationException?409:e instanceof IllegalArgumentException||e instanceof SQLException?400:500;output=new JsonObject();output.addProperty("message",status==500?"Дерекқорды оқу/сақтау қатесі.":e.getMessage());}
        byte[] bytes=gson.toJson(output).getBytes(StandardCharsets.UTF_8);x.getResponseHeaders().set("Content-Type","application/json; charset=utf-8");x.getResponseHeaders().set("Cache-Control","no-store");x.sendResponseHeaders(status,bytes.length);try(var out=x.getResponseBody()){out.write(bytes);}
    }
    public static void main(String[] args) throws Exception {
        String token=System.getenv("MORI_BACKEND_TOKEN");if(token==null||token.length()<24)throw new IllegalArgumentException("Gateway token required");
        var app=new WebServer(Path.of(args[1]),token);var server=HttpServer.create(new InetSocketAddress("127.0.0.1",Integer.parseInt(args[0])),0);server.createContext("/api/library",app::handle);server.start();System.out.println("MORI_JAVA_READY:"+server.getAddress().getPort());
    }
}
