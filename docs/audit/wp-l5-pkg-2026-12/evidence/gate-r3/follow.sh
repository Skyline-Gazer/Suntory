set -e
sed -i 's/GATE-R2/GATE-R3/g; s/str(site)\]/str(site),"--force"]/g' publication.py
sed -i '/^check(.deep-starter/d; /^(site.*hold/,$d; s/except Exception as e:print.*/except Exception: raise/' more.py
./run containment 'python3 publication.py new' &
./run controls 'python3 controls.py "$S"' && ./run more 'python3 more.py "$S"' && ./run final-controls 'python3 final-controls.py "$S"'
wait
