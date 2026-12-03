class RemoteLibrary extends MoriLibrary {
  constructor(data){super(data.state);this.version=data.version;}
  static async request(path,method='GET',body){
    const response=await fetch('/api/library'+path,{method,headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,cache:'no-store'});
    const data=await response.json();if(!response.ok){const e=Error(data.message||'Сақтау қатесі.');e.conflict=response.status===409;throw e;}return data;
  }
  static async connect(legacy){
    let data=await this.request('/state');
    if(!data.initialized)data=await this.request('/import','POST',{state:legacy.state});
    return new RemoteLibrary(data);
  }
  async refresh(){const data=await RemoteLibrary.request('/state');this.state=new MoriLibrary(data.state).state;this.version=data.version;}
  async change(path,method,body={}){
    const data=await RemoteLibrary.request(path,method,{...body,version:this.version,role});
    this.state=new MoriLibrary(data.state).state;this.version=data.version;return data;
  }
  saveBook(book){return this.change(book.id?'/books/'+encodeURIComponent(book.id):'/books',book.id?'PUT':'POST',{book});}
  deleteBook(id){return this.change('/books/'+encodeURIComponent(id),'DELETE');}
  registerReader(name){return this.change('/readers','POST',{name});}
  issue(bookId,readerId,dueDate){return this.change('/loans','POST',{bookId,readerId,dueDate});}
  returnBook(id){return this.change('/loans/'+encodeURIComponent(id)+'/return','POST');}
  rate(bookId,readerId,value){return this.change('/ratings','POST',{bookId,readerId,value:Number(value)});}
  requestBook(bookId,readerId,comment,source,loanDays){return this.change('/requests','POST',{bookId,readerId,comment,source,loanDays:Number(loanDays)});}
  setRequestDays(id,readerId,loanDays){return this.change('/requests/'+encodeURIComponent(id),'PUT',{readerId,loanDays:Number(loanDays)});}
  savePreferences(readerId,settings){return this.change('/preferences','PUT',{readerId,settings});}
  cancelRequest(id,readerId){return this.change('/requests/'+encodeURIComponent(id)+'/cancel','POST',{readerId});}
  processRequest(id,action,dueDate,resolution){return this.change('/requests/'+encodeURIComponent(id)+'/process','POST',{action,dueDate,resolution});}
}
