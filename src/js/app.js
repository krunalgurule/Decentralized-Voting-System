//import "../css/style.css"

const Web3 = require('web3');
const contract = require('@truffle/contract');

const votingArtifacts = require('../../build/contracts/Voting.json');
var VotingContract = contract(votingArtifacts)


window.App = {
  refreshCandidates: function(instance) {
    instance.getCountCandidates().then(function(total){
      $("#boxCandidate").empty();
      for (var i = 0; i < total; i++){
        instance.getCandidate(i+1).then(function(data){
          var id = data[0];
          var name = data[1];
          var party = data[2];
          var voteCount = data[3];
          var viewCandidates = `<tr><td> <input class="form-check-input" type="radio" name="candidate" value="${id}" id="${id}">${name}</td><td>${party}</td><td>${voteCount}</td></tr>`;
          $("#boxCandidate").append(viewCandidates);
        })
      }
    })
  },
  refreshDates: function(instance) {
    instance.getDates().then(function(result){
      var startDate = new Date(result[0]*1000);
      var endDate = new Date(result[1]*1000);
      $("#dates").text( startDate.toDateString(("#DD#/#MM#/#YYYY#")) + " - " + endDate.toDateString("#DD#/#MM#/#YYYY#"));
    }).catch(function(err){
      console.error("ERROR! " + err.message)
    })
  },
  eventStart: function() { 
    window.ethereum.request({ method: 'eth_requestAccounts' }).then(function(accounts){
      var fromAccount = accounts && accounts.length ? accounts[0] : undefined;
      // Use Web3's currentProvider for @truffle/contract
      VotingContract.setProvider(window.eth.currentProvider)
      if (fromAccount){
        VotingContract.defaults({ from: fromAccount, gas: 6654755 });
      }

      // Load account data
      App.account = fromAccount || 'Unknown';
      $("#accountAddress").html("Your Account: " + App.account);
      return VotingContract.deployed();
    }).then(function(instance){
     instance.getCountCandidates().then(function(countCandidates){

            $(document).ready(function(){
              $('#addCandidate').click(function() {
                  var nameCandidate = $('#name').val();
                  var partyCandidate = $('#party').val();
                  if (!nameCandidate || !partyCandidate) {
                    alert('Please enter both candidate name and party.');
                    return;
                  }
                  instance.addCandidate(nameCandidate, partyCandidate)
                    .then(function(result){ 
                      alert('Candidate added successfully. Redirecting to voting page...');
                      // Redirect to voter page preserving JWT in query string
                      window.location.replace('/index.html' + window.location.search);
                    })
                    .catch(function(err){
                      console.error('addCandidate failed:', err);
                      alert('Adding candidate failed: ' + (err?.message || err));
                    });

            });   
              $('#addDate').click(function(){             
                  var startDate = Date.parse(document.getElementById("startDate").value)/1000;

                  var endDate =  Date.parse(document.getElementById("endDate").value)/1000;
                  if (!startDate || !endDate) {
                    alert('Please select both start and end date.');
                    return;
                  }
                  if (endDate <= startDate) {
                    alert('End date must be after start date.');
                    return;
                  }
                  instance.setDates(startDate, endDate)
                    .then(function(rslt){ 
                      alert('Voting dates set successfully. Redirecting to voting page...');
                      window.location.replace('/index.html' + window.location.search);
                    })
                    .catch(function(err){
                      console.error('setDates failed:', err);
                      alert('Setting dates failed: ' + (err?.message || err) + '\nNote: Dates can be set only once, start must be within ~11.5 days and before end.');
                    });

              });     

              App.refreshDates(instance);
          });
             
          App.refreshCandidates(instance);
         
         window.countCandidates = countCandidates 
       });

       instance.checkVote().then(function (voted) {
           console.log(voted);
           if(!voted)  {
             $("#voteButton").attr("disabled", false);

           }
       });

    }).catch(function(err){ 
       console.error("ERROR! " + err.message)
     })
  },

  vote: function() {    
    var candidateID = $("input[name='candidate']:checked").val();
    if (!candidateID) {
      $("#msg").html("<p>Please vote for a candidate.</p>")
      return
    }
    VotingContract.deployed().then(function(instance){
      // Preflight checks: time window and has not voted
      return Promise.all([
        instance.getDates(),
        instance.checkVote()
      ]).then(function(values){
        var dates = values[0];
        var hasVoted = values[1];
        var nowSec = Math.floor(Date.now()/1000);
        var start = parseInt(dates[0]);
        var end = parseInt(dates[1]);
        if (!(start <= nowSec && end > nowSec)){
          $("#msg").html("<p style=\"color:red\">Voting is not active right now.</p>");
          alert('Voting not active. Start: ' + new Date(start*1000).toString() + '\nEnd: ' + new Date(end*1000).toString());
          return Promise.reject(new Error('Voting not active'));
        }
        if (hasVoted){
          $("#msg").html("<p style=\"color:red\">You have already voted with this account.</p>");
          alert('This account has already voted. Switch MetaMask account to vote again.');
          return Promise.reject(new Error('Already voted'));
        }
        // Ensure MetaMask is connected and permissions granted
        return window.ethereum.request({ method: 'eth_requestAccounts' }).then(function(accounts){
          var fromAccount = accounts && accounts.length ? accounts[0] : undefined;
          $("#voteButton").attr("disabled", true);
          $("#msg").html("<p>Submitting transaction...</p>");
          return instance.vote(parseInt(candidateID), { from: fromAccount });
        });
      }).then(function(result){
        $("#msg").html("<p>Voted</p>");
        setTimeout(function(){ window.location.reload(); }, 1200);
      }).catch(function(err){
        if (err && err.message && (err.message.includes('Voting not active') || err.message.includes('Already voted'))) {
          return; // already surfaced
        }
        console.error('vote failed:', err);
        $("#voteButton").attr("disabled", false);
        $("#msg").html("<p style=\"color:red\">Vote failed: " + (err?.message || err) + "</p>");
        alert('Vote failed: ' + (err?.message || err) + '\nPossible reasons: voting window not active; already voted; wrong network/account.');
      });
    }).catch(function(err){ 
      console.error("ERROR! " + err.message)
    })
  }
}

window.addEventListener("load", function() {
  if (typeof web3 !== "undefined") {
    console.warn("Using web3 detected from external source like Metamask")
    window.eth = new Web3(window.ethereum)
    if (window.ethereum && window.ethereum.on) {
      // Reload the page when user switches account or network so defaults/from address stay in sync
      window.ethereum.on('accountsChanged', function() {
        console.log('accountsChanged → reloading');
        window.location.reload();
      });
      window.ethereum.on('chainChanged', function() {
        console.log('chainChanged → reloading');
        window.location.reload();
      });
    }
  } else {
    console.warn("No web3 detected. Falling back to http://localhost:7545. You should remove this fallback when you deploy live, as it's inherently insecure. Consider switching to Metamask for deployment. More info here: http://truffleframework.com/tutorials/truffle-and-metamask")
    window.eth = new Web3(new Web3.providers.HttpProvider("http://127.0.0.1:7545"))
  }
  window.App.eventStart()
})
